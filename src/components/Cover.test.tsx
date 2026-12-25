// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Cover } from './Cover';

describe('Cover', () => {
  it('표지 API 이미지를 보여준다', () => {
    render(<Cover workId="work123456" title="테스트 웹툰" />);
    expect(screen.getByAltText('테스트 웹툰 표지')).toHaveAttribute('src', '/api/cover/work123456');
  });

  it('이미지를 못 불러오면 제목만 찍힌 표지로 대체한다', () => {
    render(<Cover workId="work123456" title="테스트 웹툰" />);
    fireEvent.error(screen.getByAltText('테스트 웹툰 표지'));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('테스트 웹툰')).toBeInTheDocument();
  });

  it('마운트 전에 이미 실패한 이미지도 제목 표지로 대체한다', () => {
    // 서버 렌더링된 img 가 hydration 전에 실패한 상황: 로드는 끝났는데 크기가 0
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);
    render(<Cover workId="work123456" title="테스트 웹툰" />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('테스트 웹툰')).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('따로 모은 작품이면 PRIVATE 표시를 붙인다', () => {
    const { rerender } = render(<Cover workId="work123456" title="테스트 웹툰" isPrivate />);
    expect(screen.getByText('PRIVATE')).toBeInTheDocument();
    rerender(<Cover workId="work123456" title="테스트 웹툰" />);
    expect(screen.queryByText('PRIVATE')).not.toBeInTheDocument();
  });
});
