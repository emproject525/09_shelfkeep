/**
 * 페이지 로딩 표시. 부모 레이아웃과 상관없이 화면 정가운데에 오도록 화면 전체에 겹쳐 둔다.
 * (배경이 투명하고 클릭을 막지 않으므로 헤더는 그대로 보이고 눌린다.)
 */
export function Loading({ label = '책장을 넘기는 중…' }: { label?: string }) {
  return (
    <div className="pointer-events-none fixed inset-0 grid place-items-center">
      <p role="status" className="text-sm text-ink-soft">
        {label}
      </p>
    </div>
  );
}
