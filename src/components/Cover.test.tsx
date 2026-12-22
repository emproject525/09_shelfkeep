// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
});
