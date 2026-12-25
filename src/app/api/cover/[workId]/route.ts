import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import { accessibleRoots, getCoverImageId, isDriveId, openImage } from '@/lib/drive';

/** 작품 표지 이미지. 표지가 없으면 404 (화면에서 대체 표지를 보여준다). */
export async function GET(_request: NextRequest, { params }: RouteContext<'/api/cover/[workId]'>) {
  const session = await getSession();
  if (!session) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const { workId } = await params;
  if (!isDriveId(workId)) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const roots = accessibleRoots(session.email);
  const coverId = await getCoverImageId(workId, roots);
  const image = coverId ? await openImage(coverId, roots) : null;
  if (!image) {
    return new NextResponse('Not Found', { status: 404 });
  }
  return new NextResponse(image.stream, {
    headers: {
      'Content-Type': image.mimeType,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
