import React, { useEffect, useRef } from 'react';
import { Minimize2 } from 'lucide-react';

interface FullScreenOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  ariaLabel?: string;
}

export const FullScreenOverlay: React.FC<FullScreenOverlayProps> = ({
  isOpen,
  onClose,
  children,
  ariaLabel = 'Full-screen clock',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const el = containerRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {
        // Fallback: overlay still fills viewport 100vw x 100vh cleanly if iframe denies Fullscreen API
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isOpen) {
        // Keep open or close gracefully if user pressed browser Esc
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black text-white"
    >
      {children}
      <button
        type="button"
        onClick={onClose}
        className="fixed top-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-white/20 bg-black/55 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-emerald-400 min-h-[40px]"
        aria-label="Exit full screen"
      >
        <Minimize2 className="h-4 w-4" />
        <span>Exit Fullscreen</span>
      </button>
    </div>
  );
};
