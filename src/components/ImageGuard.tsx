'use client';

import { useEffect } from 'react';

/**
 * 모든 이미지의 우클릭 메뉴와 드래그를 막는다. (document 에 한 번만 걸어서 이후 추가되는 이미지도 적용)
 * 롱프레스 저장 메뉴(iOS), 선택 표시는 globals.css 의 img 규칙이 막는다.
 */
export function ImageGuard() {
  useEffect(() => {
    const block = (event: Event) => {
      if (event.target instanceof HTMLImageElement) {
        event.preventDefault();
      }
    };
    document.addEventListener('contextmenu', block);
    document.addEventListener('dragstart', block);
    return () => {
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('dragstart', block);
    };
  }, []);
  return null;
}
