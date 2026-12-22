export function Loading({ label = '책장을 넘기는 중…' }: { label?: string }) {
  return <p className="py-24 text-center font-serif text-sm text-ink-soft">{label}</p>;
}
