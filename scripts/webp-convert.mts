/**
 * Drive 의 PNG 를 webp 로 바꾼다. 로컬에서만 실행하는 관리용 스크립트 (사이트 코드와 무관).
 * 사용법과 주의사항: docs/drive.md → "webp 변환 스크립트"
 *
 *   pnpm drive:webp                    미리보기 (읽기만): 무손실 기준
 *   pnpm drive:webp --compare          미리보기: 무손실 vs 손실(85) 비교
 *   pnpm drive:webp --only 작품이름     특정 작품만 (폴더 이름 또는 id)
 *   pnpm drive:webp --apply            실제 교체 (서비스 계정이 루트 폴더 '편집자' 여야 함)
 *   pnpm drive:webp --quality 90       무손실 대신 손실 압축(품질 1~100)
 *
 * 교체 방식: 새 파일을 만들지 않고 기존 파일의 내용과 이름(01.png → 01.webp)만 바꾼다.
 * 파일 id·소유자·순서가 그대로이고, 원본은 Drive 버전 기록에 남는다.
 */
import { Readable } from 'node:stream';
import { parseArgs } from 'node:util';
import { auth, drive, type drive_v3 } from '@googleapis/drive';
import sharp from 'sharp';

const FOLDER_MIME = 'application/vnd.google-apps.folder';
/** webp 의 가로/세로 최대 크기 */
const WEBP_MAX_SIDE = 16383;

const { values: args } = parseArgs({
  options: {
    apply: { type: 'boolean', default: false },
    compare: { type: 'boolean', default: false },
    quality: { type: 'string' },
    only: { type: 'string' },
    limit: { type: 'string' },
    concurrency: { type: 'string', default: '4' },
  },
});

const quality = args.quality ? Number(args.quality) : undefined;
if (quality !== undefined && !(quality >= 1 && quality <= 100)) {
  throw new Error('--quality 는 1~100 사이 숫자여야 합니다.');
}
if (args.apply && args.compare) {
  throw new Error('--apply 와 --compare 는 같이 쓸 수 없습니다.');
}

type Task = { id: string; name: string; path: string; siblings: Set<string> };
type Result =
  | { task: Task; status: 'converted' | 'preview'; before: number; after: number; lossy?: number }
  | { task: Task; status: 'skipped'; before: number; reason: string }
  | { task: Task; status: 'failed'; reason: string };

function readKey(): { client_email: string; private_key: string } {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY 가 없습니다. --env-file=.env 로 실행하세요.');
  }
  const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  return JSON.parse(json);
}

const rootId = process.env.DRIVE_ROOT_FOLDER_ID;
if (!rootId) {
  throw new Error('DRIVE_ROOT_FOLDER_ID 가 없습니다.');
}

const key = readKey();
const client = drive({
  version: 'v3',
  auth: new auth.JWT({
    email: key.client_email,
    key: key.private_key,
    // 미리보기는 읽기 전용 권한만 요청한다.
    scopes: [
      args.apply
        ? 'https://www.googleapis.com/auth/drive'
        : 'https://www.googleapis.com/auth/drive.readonly',
    ],
  }),
});

async function listChildren(folderId: string): Promise<drive_v3.Schema$File[]> {
  const files: drive_v3.Schema$File[] = [];
  let pageToken: string | undefined;
  do {
    const res = await client.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, size)',
      pageSize: 1000,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    files.push(...(res.data.files ?? []));
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);
  return files;
}

/** 사이트와 같은 범위: 루트/작품/*.png, 루트/작품/회차/*.png */
async function collectTasks(): Promise<Task[]> {
  const tasks: Task[] = [];
  const works = (await listChildren(rootId!)).filter((file) => file.mimeType === FOLDER_MIME);
  const targets = args.only
    ? works.filter((work) => work.name === args.only || work.id === args.only)
    : works;
  if (args.only && targets.length === 0) {
    throw new Error(`작품을 찾을 수 없습니다: ${args.only}`);
  }

  const addPngs = (children: drive_v3.Schema$File[], path: string) => {
    const siblings = new Set(children.map((child) => (child.name ?? '').toLowerCase()));
    for (const child of children) {
      if (child.mimeType === 'image/png' && child.id && child.name) {
        tasks.push({ id: child.id, name: child.name, path: `${path}/${child.name}`, siblings });
      }
    }
  };

  for (const work of targets) {
    const children = await listChildren(work.id!);
    addPngs(children, work.name!);
    for (const episode of children.filter((child) => child.mimeType === FOLDER_MIME)) {
      addPngs(await listChildren(episode.id!), `${work.name}/${episode.name}`);
    }
  }
  return args.limit ? tasks.slice(0, Number(args.limit)) : tasks;
}

const toWebpName = (name: string) =>
  /\.png$/i.test(name) ? name.replace(/\.png$/i, '.webp') : `${name}.webp`;

const encode = (input: Buffer, lossyQuality?: number) =>
  sharp(input, { limitInputPixels: false })
    .webp(lossyQuality ? { quality: lossyQuality, effort: 5 } : { lossless: true, effort: 5 })
    .toBuffer();

async function processTask(task: Task): Promise<Result> {
  try {
    const res = await client.files.get(
      { fileId: task.id, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer' },
    );
    const input = Buffer.from(res.data as ArrayBuffer);
    const before = input.byteLength;

    const { width = 0, height = 0 } = await sharp(input, { limitInputPixels: false }).metadata();
    if (width > WEBP_MAX_SIDE || height > WEBP_MAX_SIDE) {
      return { task, status: 'skipped', before, reason: `크기 초과 ${width}x${height}` };
    }
    const newName = toWebpName(task.name);
    if (task.siblings.has(newName.toLowerCase())) {
      return { task, status: 'skipped', before, reason: `${newName} 이(가) 이미 있음` };
    }

    const output = await encode(input, quality);
    if (output.byteLength >= before) {
      return { task, status: 'skipped', before, reason: '변환해도 줄지 않음' };
    }

    if (args.compare) {
      const lossy = await encode(input, 85);
      return { task, status: 'preview', before, after: output.byteLength, lossy: lossy.byteLength };
    }
    if (!args.apply) {
      return { task, status: 'preview', before, after: output.byteLength };
    }

    await client.files.update({
      fileId: task.id,
      supportsAllDrives: true,
      requestBody: { name: newName, mimeType: 'image/webp' },
      media: { mimeType: 'image/webp', body: Readable.from(output) },
      fields: 'id',
    });
    return { task, status: 'converted', before, after: output.byteLength };
  } catch (error) {
    return {
      task,
      status: 'failed',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

async function runPool<T, R>(items: T[], size: number, worker: (item: T) => Promise<R>) {
  const results: R[] = [];
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const item = items[next++];
        results.push(await worker(item));
        done += 1;
        process.stdout.write(`\r  ${done} / ${items.length}`);
      }
    }),
  );
  process.stdout.write('\n');
  return results;
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)}MB`;
const pct = (after: number, before: number) =>
  before ? `${Math.round((1 - after / before) * 100)}% 감소` : '-';

const mode = args.apply ? '실제 교체' : args.compare ? '미리보기 (비교)' : '미리보기';
const encoding = quality ? `손실 품질 ${quality}` : '무손실';
console.log(`[${mode}] ${encoding}${args.only ? ` · 작품: ${args.only}` : ''}`);

const tasks = await collectTasks();
console.log(`대상 PNG ${tasks.length}장`);
if (tasks.length === 0) {
  process.exit(0);
}

const results = await runPool(tasks, Number(args.concurrency), processTask);
const ok = results.filter(
  (result): result is Extract<Result, { after: number }> =>
    result.status === 'converted' || result.status === 'preview',
);
const skipped = results.filter((result) => result.status === 'skipped');
const failed = results.filter((result) => result.status === 'failed');

const before = ok.reduce((sum, result) => sum + result.before, 0);
const after = ok.reduce((sum, result) => sum + result.after, 0);
console.log(
  `\n${args.apply ? '교체' : '변환 가능'} ${ok.length}장: ${mb(before)} → ${mb(after)} (${pct(after, before)})`,
);
if (args.compare) {
  const lossy = ok.reduce((sum, result) => sum + (result.lossy ?? 0), 0);
  console.log(`  손실(85)이면: ${mb(before)} → ${mb(lossy)} (${pct(lossy, before)})`);
}
if (skipped.length) {
  console.log(`\n건너뜀 ${skipped.length}장`);
  for (const result of skipped) {
    console.log(`  - ${result.task.path}: ${result.status === 'skipped' ? result.reason : ''}`);
  }
}
if (failed.length) {
  console.log(`\n실패 ${failed.length}장`);
  for (const result of failed) {
    console.log(`  - ${result.task.path}: ${result.status === 'failed' ? result.reason : ''}`);
  }
  process.exitCode = 1;
}
