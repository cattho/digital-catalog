import { useEffect, useState } from "react";
import { getStoreInitials } from "~/lib/store-theme";

export function ProductImage({
  src,
  name,
  className = "",
  loading = "lazy",
  fetchPriority = "auto",
}: {
  src?: string;
  name: string;
  className?: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={name}
        className={`flex items-center justify-center bg-[var(--store-placeholder)] ${className}`}
      >
        <span className="text-3xl font-black tracking-tight text-[var(--store-ink)]/20">
          {getStoreInitials(name)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      className={`mix-blend-multiply ${className}`}
      loading={loading}
      fetchPriority={fetchPriority}
      onError={() => setFailed(true)}
    />
  );
}
