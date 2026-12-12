import { resolveMediaUrl } from "@/lib/api";

export function BackendImage({
  src,
  alt,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  className: string;
}) {
  const url = resolveMediaUrl(src);
  return url ? (
    // Image URLs come from backend media fields; a local placeholder avoids fake content.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className={className} />
  ) : (
    <div className={`${className} bg-emerald-50`} role="img" aria-label={`${alt} image unavailable`} />
  );
}
