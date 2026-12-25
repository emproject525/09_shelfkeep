import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import { accessibleRoots, isDriveId, openImage } from '@/lib/drive';

/**
 * 드라이브 이미지를 로그인한 사용자에게만 스트리밍한다.
 * 드라이브 공개 URL 을 쓰지 않으므로 파일은 계속 비공개로 유지된다.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<'/api/image/[fileId]'>) {
  const session = await getSession();
  if (!session) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const { fileId } = await params;
  if (!isDriveId(fileId)) {
    return new NextResponse('Not Found', { status: 404 });
  }

  // 볼 수 없는 루트(따로 모은 폴더 등)의 이미지는 존재를 드러내지 않도록 404
  const image = await openImage(fileId, accessibleRoots(session.email));
  if (!image) {
    return new NextResponse('Not Found', { status: 404 });
  }
  return new NextResponse(image.stream, {
    headers: {
      'Content-Type': image.mimeType,
      // private: 브라우저에만 캐시하고 CDN 등 공유 캐시에는 남기지 않는다 (로그인 확인을 건너뛰게 되므로).
      // 캡처 이미지는 바뀌지 않으므로 1년 + immutable: 한 번 본 이미지는 서버에 다시 묻지 않는다.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
