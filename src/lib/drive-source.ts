import 'server-only';
import { Readable } from 'node:stream';
import { auth, drive, type drive_v3 } from '@googleapis/drive';
import { env } from './env';
import type { DriveFile } from './drive-utils';
import { fakeDriveSource } from './fake-drive';

/**
 * 드라이브 저수준 접근 인터페이스.
 * 실제 구현은 Google Drive API, E2E 테스트에서는 고정 데이터(fake-drive)를 쓴다.
 */
export type DriveSource = {
  listChildren(folderId: string): Promise<DriveFile[]>;
  getFile(fileId: string): Promise<DriveFile | null>;
  download(fileId: string): Promise<ReadableStream<Uint8Array>>;
};

let client: drive_v3.Drive | null = null;

function getClient(): drive_v3.Drive {
  if (!client) {
    const key = env.serviceAccountKey;
    // GoogleAuth 의 `credentials` 옵션은 deprecated 라서 JWT 클라이언트를 직접 만든다.
    const jwt = new auth.JWT({
      email: key.client_email,
      key: key.private_key,
      scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    });
    client = drive({ version: 'v3', auth: jwt });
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

const googleDriveSource: DriveSource = {
  async listChildren(folderId) {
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
  },

  async getFile(fileId) {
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
  },

  async download(fileId) {
    const res = await getClient().files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'stream' },
    );
    return Readable.toWeb(res.data as unknown as Readable) as ReadableStream<Uint8Array>;
  },
};

/**
 * E2E_FAKE_DRIVE=1 이면 가짜 드라이브를 쓴다.
 * Vercel 배포 환경에서는 설정 실수가 있어도 절대 가짜 드라이브를 쓰지 않는다.
 */
export function getDriveSource(): DriveSource {
  if (process.env.E2E_FAKE_DRIVE === '1' && !process.env.VERCEL) {
    return fakeDriveSource;
  }
  return googleDriveSource;
}
