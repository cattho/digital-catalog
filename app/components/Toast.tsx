import { useEffect } from "react";
import { CheckCircle2 } from "lucide-react";

export function Toast({
  message,
  isVisible,
  onClose,
}: {
  message: string;
  isVisible: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000); // 3 segundos visible
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-20 z-[9999] w-[90%] -translate-x-1/2 sm:top-24 sm:w-auto sm:min-w-[300px]"
    >
      <div className="store-fade-enter flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[var(--store-ink)] px-5 py-3.5 text-[var(--store-bg)] shadow-2xl shadow-[#07120e]/30">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--store-lime)]" />
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  );
}
