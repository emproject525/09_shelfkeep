import 'server-only';
import { Readable } from 'node:stream';
import { auth, drive, type drive_v3 } from '@googleapis/drive';
import { cacheLife } from 'next/cache';
import { env } from './env';
import type { Episode, ImageFile, Work } from './types';

/**
 * Google Drive 접근 계층.
 *
 * 폴더 구조:
 *   DRIVE_ROOT_FOLDER_ID/
 *     작품명/
 *       cover.jpg            (선택) 표지
 *       001화/01.png ...      회차 폴더 안의 이미지
 *       또는 이미지를 작품 폴더에 바로 넣어도 된다(단편/단권).
 */

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp'];
const COVER_NAME = /^cover\.(png|jpe?g|webp)$/i;


type DriveFile = { id: string; name: string; mimeType: string; parents: string[] };

/** Drive 파일 id 형식 검사. 쿼리 문자열에 들어가므로 외부 입력은 반드시 거친다. */
export function isDriveId(value: string): boolean {
  return /^[A-Za-z0-9_-]{10,100}$/.test(value);
}

const collator =new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
const byName = (a: { name: string }, b: { name: string }) => collator.compare(a.name, b.name);

let client: drive_v3.Drive | null = null;

function getClient(): drive_v3.Drive {
  if (!client) {
    const key = env.serviceAccountKey;
    const googleAuth = new auth.GoogleAuth({
      credentials: { client_email: key.client_email, private_key: key.private_key },
      scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    });
    client = drive({ version: 'v3', auth: googleAuth });
  }
  return client;
}

function toDriveFile(file: drive_v3.Schema$File): DriveFile {
  return {
    id: file.id ?? '',
    name: file.name ?? '',
    mimeType: file.mimeType ?? '',
    parents: file.parents ?? [],
  };
}

async function listChildren(folderId: string): Promise<DriveFile[]> {
  const files: DriveFile[] = [];
  let pageToken: string | undefined;
  do {
    const res = await getClient().files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, parents)',
      pageSize: 1000,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    files.push(...(res.data.files ?? []).map(toDriveFile));
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);
  return files;
}

async function getFile(fileId: string): Promise<DriveFile | null> {
  try {
    const res = await getClient().files.get({
      fileId,
      fields: 'id, name, mimeType, parents',
      supportsAllDrives: true,
    });
    return toDriveFile(res.data);
  } catch {
    return null;
  }
}

const isFolder = (file: DriveFile) => file.mimeType === FOLDER_MIME;
const isImage = (file: DriveFile) => IMAGE_MIMES.includes(file.mimeType);

/** 루트 폴더 아래의 작품 목록 */
export async function listWorks(): Promise<Work[]> {
  'use cache';
  cacheLife('minutes');
  const children = await listChildren(env.driveRootFolderId);
  return children.filter(isFolder).map(({ id, name }) => ({ id, name })).sort(byName);
}

/** 작품 정보와 회차 목록. 루트 아래 작품이 아니면 null */
export async function getWork(workId: string): Promise<{ work: Work; episodes: Episode[] } | null> {
  'use cache';
  cacheLife('minutes');
  const file = await getFile(workId);
  if (!file || !isFolder(file) || !file.parents.includes(env.driveRootFolderId)) {
    return null;
  }
  const children = await listChildren(workId);
  const episodes: Episode[] = children
    .filter(isFolder)
    .map(({ id, name }) => ({ id, name }))
    .sort(byName);
  // 작품 폴더에 표지 외 이미지가 바로 있으면 작품 폴더 자체를 하나의 회차로 취급한다.
  if (children.some((child) => isImage(child) && !COVER_NAME.test(child.name))) {
    episodes.unshift({ id: workId, name: '본문' });
  }
  return { work: { id: file.id, name: file.name }, episodes };
}

/** 회차 이미지 목록. 해당 작품의 회차가 아니면 null */
export async function getEpisodeImages(
  workId: string,
  episodeId: string,
): Promise<{ episode: Episode; images: ImageFile[] } | null> {
  'use cache';
  cacheLife('minutes');
  const work = await getWork(workId);
  const episode = work?.episodes.find((item) => item.id === episodeId);
  if (!episode) {
    return null;
  }
  const children = await listChildren(episodeId);
  const images = children
    .filter((child) => isImage(child) && !(episodeId === workId && COVER_NAME.test(child.name)))
    .map(({ id, name }) => ({ id, name }))
    .sort(byName);
  return { episode, images };
}

/** 표지 이미지 id: cover.* 가 있으면 그것, 없으면 첫 회차의 첫 이미지 */
export async function getCoverImageId(workId: string): Promise<string | null> {
  'use cache';
  cacheLife('hours');
  const work = await getWork(workId);
  if (!work) {
    return null;
  }
  const children = await listChildren(workId);
  const cover = children.find((child) => isImage(child) && COVER_NAME.test(child.name));
  if (cover) {
    return cover.id;
  }
  const first = work.episodes[0];
  if (!first) {
    return null;
  }
  const result = await getEpisodeImages(workId, first.id);
  return result?.images[0]?.id ?? null;
}

/**
 * 이미지 파일을 스트림으로 가져온다. 루트 폴더 하위의 이미지가 아니면 null.
 * (서비스 계정에 다른 폴더가 공유돼 있어도 루트 밖 파일은 내보내지 않는다.)
 */
export async function openImage(
  fileId: string,
): Promise<{ stream: ReadableStream<Uint8Array>; mimeType: string } | null> {
  const file = await getFile(fileId);
  if (!file || !isImage(file) || !(await isUnderRoot(file))) {
    return null;
  }
  const res = await getClient().files.get(
    { fileId, alt: 'media', supportsAllDrives: true },
    { responseType: 'stream' },
  );
  const stream = Readable.toWeb(res.data as unknown as Readable) as ReadableStream<Uint8Array>;
  return { stream, mimeType: file.mimeType };
}

/** 이미지 → 회차/작품 → 루트 순으로 최대 2단계 위까지 확인한다. */
async function isUnderRoot(file: DriveFile): Promise<boolean> {
  const root = env.driveRootFolderId;
  for (const parentId of file.parents) {
    if (parentId === root) {
      return true;
    }
    const parent = await getFolderParents(parentId);
    if (parent.includes(root)) {
      return true;
    }
    for (const grandId of parent) {
      if ((await getFolderParents(grandId)).includes(root)) {
        return true;
      }
    }
  }
  return false;
}

async function getFolderParents(folderId: string): Promise<string[]> {
  'use cache';
  cacheLife('hours');
  const folder = await getFile(folderId);
  return folder && isFolder(folder) ? folder.parents : [];
}
