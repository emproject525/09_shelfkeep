export function Loading({ label = '불러오는 중…' }: { label?: string }) {
  return <p className="py-20 text-center text-sm text-muted">{label}</p>;
}
