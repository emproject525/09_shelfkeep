import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import { accessibleRoots, getWork } from '@/lib/drive';
import { parseProgressInput } from '@/lib/progress';
import { saveProgress } from '@/lib/progress-store';

/** 요청 본문 최대 크기. 기록 하나는 수백 바이트다. */
const MAX_BODY = 2048;

/**
 * 읽은 위치 저장. 뷰어가 페이지를 떠날 때 sendBeacon 으로 한 번 보낸다.
 * 저장소 실패는 화면에 영향이 없으므로 항상 204 로 끝낸다 (입력이 잘못된 경우만 4xx).
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return new NextResponse(null, { status: 401 });
  }
  // 다른 사이트에서 보낸 요청 거부 (SameSite=Lax 쿠키와 함께 이중 방어)
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return new NextResponse(null, { status: 403 });
  }

  // 본문을 읽기 전에 크기부터 확인한다 (큰 요청을 메모리에 올리지 않도록).
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) {
    return new NextResponse(null, { status: 413 });
  }
  const text = await request.text();
  if (text.length > MAX_BODY) {
    return new NextResponse(null, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const input = parseProgressInput(body);
  if (!input) {
    return new NextResponse(null, { status: 400 });
  }

  // 볼 수 있는 작품의 실제 회차인지 확인한다 (회차 이름도 서버 값으로 맞춘다).
  const work = await getWork(input.workId, accessibleRoots(session.email));
  const episode = work?.episodes.find((item) => item.id === input.episodeId);
  if (!episode) {
    return new NextResponse(null, { status: 404 });
  }

  await saveProgress(session.email, { ...input, episodeName: episode.name });
  return new NextResponse(null, { status: 204 });
}
