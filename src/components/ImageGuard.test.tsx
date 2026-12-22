// @vitest-environment jsdom
import { createEvent, fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImageGuard } from './ImageGuard';

function setup() {
  return render(
    <>
      <ImageGuard />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/x.png" alt="이미지" />
      <p>글자</p>
    </>,
  );
}

describe('ImageGuard', () => {
  it.each(['contextMenu', 'dragStart'] as const)('이미지의 %s 를 막는다', (type) => {
    const { getByAltText } = setup();
    const img = getByAltText('이미지');
    const event = createEvent[type](img);
    fireEvent(img, event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('이미지가 아닌 곳의 우클릭은 그대로 둔다', () => {
    const { getByText } = setup();
    const text = getByText('글자');
    const event = createEvent.contextMenu(text);
    fireEvent(text, event);
    expect(event.defaultPrevented).toBe(false);
  });
});
