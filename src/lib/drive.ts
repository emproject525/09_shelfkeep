import 'server-only';
import { cacheLife } from 'next/cache';
import { env } from './env';
import { getDriveSource } from './drive-source';
import {
  buildEpisodes,
  compareByName,
  decodeText,
  isCover,
  isFolder,
  isImage,
  pickEpisodeImages,
  type DriveFile,
} from './drive-utils';
import type { Episode, ImageFile, Work, WorkInfo } from './types';
import { INFO_MAX_BYTES, isInfoFile, parseWorkInfo } from './work-info';

export { isDriveId } from './drive-utils';

/**
 * 서재 도메인 계층. 폴더 구조 규칙은 docs/drive.md 참고.
 */

/**
 * 루트 폴더 아래의 작품 목록. 종류 필터를 위해 작품마다 info.txt 의 종류를 함께 담는다.
 * (작품별 getWork 는 캐시되고 표지/상세 페이지와 공유된다.)
 */
export async function listWorks(): Promise<Work[]> {
  'use cache';
  cacheLife('minutes');
  const children = await getDriveSource().listChildren(env.driveRootFolderId);
  const folders = children.filter(isFolder).sort(compareByName);
  return Promise.all(
    folders.map(async ({ id, name }) => {
      const kind = (await getWork(id))?.info.kind;
      return kind ? { id, name, kind } : { id, name };
    }),
  );
}

/** 작품, 작품 정보(info.txt), 회차 목록. 루트 바로 아래 작품 폴더가 아니면 null */
export async function getWork(
  workId: string,
): Promise<{ work: Work; info: WorkInfo; episodes: Episode[] } | null> {
  'use cache';
  cacheLife('minutes');
  const source = getDriveSource();
  const file = await source.getFile(workId);
  if (!file || !isFolder(file) || !file.parents.includes(env.driveRootFolderId)) {
    return null;
  }
  const children = await source.listChildren(workId);
  const infoFile = children.find(isInfoFile);
  return {
    work: { id: file.id, name: file.name },
    info: infoFile ? await readWorkInfo(infoFile.id) : {},
    episodes: buildEpisodes(workId, children),
  };
}

/** 정보 파일을 읽는다. 너무 크거나 읽기에 실패하면 정보 없음으로 둔다 (작품 페이지는 계속 보여준다). */
async function readWorkInfo(fileId: string): Promise<WorkInfo> {
  const bytes = await readFileBytes(fileId, INFO_MAX_BYTES);
  return bytes ? parseWorkInfo(decodeText(bytes)) : {};
}

/** 파일을 끝까지 읽는다. maxBytes 를 넘거나 실패하면 null. */
async function readFileBytes(fileId: string, maxBytes: number): Promise<Uint8Array | null> {
  try {
    const reader = (await getDriveSource().download(fileId)).getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } catch {
    return null;
  }
}

/** 텍스트 회차 파일 최대 크기. 소설 한 화는 보통 수십 KB 라 넉넉한 값. */
const TEXT_EPISODE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * 회차 내용. 이미지 회차는 images, 텍스트 회차는 text 를 채운다.
 * 해당 작품의 회차가 아니면 null.
 */
export async function getEpisodeContent(
  workId: string,
  episodeId: string,
): Promise<{ episode: Episode; images: ImageFile[]; text: string | null } | null> {
  'use cache';
  cacheLife('minutes');
  const work = await getWork(workId);
  const episode = work?.episodes.find((item) => item.id === episodeId);
  if (!episode) {
    return null;
  }
  if (episode.type === 'text') {
    const bytes = await readFileBytes(episodeId, TEXT_EPISODE_MAX_BYTES);
    return { episode, images: [], text: bytes ? decodeText(bytes) : null };
  }
  const children = await getDriveSource().listChildren(episodeId);
  return { episode, images: pickEpisodeImages(children, episodeId === workId), text: null };
}

/** 표지 이미지 id: cover.* 가 있으면 그것, 없으면 첫 이미지 회차의 첫 이미지 */
export async function getCoverImageId(workId: string): Promise<string | null> {
  'use cache';
  cacheLife('hours');
  const work = await getWork(workId);
  if (!work) {
    return null;
  }
  const children = await getDriveSource().listChildren(workId);
  const cover = children.find(isCover);
  if (cover) {
    return cover.id;
  }
  // 텍스트 회차는 건너뛰고 첫 이미지 회차에서 찾는다.
  const first = work.episodes.find((episode) => episode.type === 'images');
  if (!first) {
    return null;
  }
  const result = await getEpisodeContent(workId, first.id);
  return result?.images[0]?.id ?? null;
}

/**
 * 이미지 파일을 스트림으로 가져온다. 루트 폴더 하위의 이미지가 아니면 null.
 * (서비스 계정에 다른 폴더가 공유돼 있어도 루트 밖 파일은 내보내지 않는다.)
 */
export async function openImage(
  fileId: string,
): Promise<{ stream: ReadableStream<Uint8Array>; mimeType: string } | null> {
  const meta = await getImageMeta(fileId);
  if (!meta) {
    return null;
  }
  return { stream: await getDriveSource().download(fileId), mimeType: meta.mimeType };
}

/**
 * 루트 하위 이미지인지 확인한 결과(MIME). 이미지마다 드는 Drive 메타데이터 요청을 줄이려고 캐시한다.
 * 스트림(본문)은 크고 직렬화할 수 없어서 캐시하지 않는다.
 */
async function getImageMeta(fileId: string): Promise<{ mimeType: string } | null> {
  'use cache';
  cacheLife('hours');
  const file = await getDriveSource().getFile(fileId);
  if (!file || !isImage(file) || !(await isUnderRoot(file))) {
    return null;
  }
  return { mimeType: file.mimeType };
}

/** 이미지 → 회차/작품 → 루트 순으로 최대 2단계 위까지 확인한다. */
async function isUnderRoot(file: DriveFile): Promise<boolean> {
  const root = env.driveRootFolderId;
  for (const parentId of file.parents) {
    if (parentId === root) {
      return true;
    }
    const parents = await getFolderParents(parentId);
    if (parents.includes(root)) {
      return true;
    }
    for (const grandId of parents) {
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
  const folder = await getDriveSource().getFile(folderId);
  return folder && isFolder(folder) ? folder.parents : [];
}
