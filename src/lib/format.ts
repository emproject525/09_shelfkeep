const countFormat = new Intl.NumberFormat('ko-KR');

/** 개수 표시용. 천 단위 쉼표 (1234 → '1,234'). 서버/브라우저 결과가 같도록 로케일을 고정한다. */
export function formatCount(value: number): string {
  return countFormat.format(value);
}
