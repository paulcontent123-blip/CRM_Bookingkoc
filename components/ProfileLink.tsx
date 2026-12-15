import { safeUrl, shortLink } from '@/lib/format';

/** Link kênh bấm được, mở tab mới; không kích hoạt thao tác của dòng/thẻ chứa nó. */
export default function ProfileLink({ url }: { url?: string | null }) {
  if (!url || safeUrl(url) === '#' || url.includes('placeholder')) return <>{shortLink(url)}</>;
  return (
    <a href={safeUrl(url)} target="_blank" rel="noreferrer" title="Mở profile" style={{ color: 'var(--org)' }} onClick={(e) => e.stopPropagation()}>
      {shortLink(url)} ↗
    </a>
  );
}
