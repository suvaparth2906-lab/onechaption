import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const GlassModal: React.FC<GlassModalProps> = ({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'glass-modal-title' : undefined}
    >
      {/* Dimmed blurred backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-md [-webkit-backdrop-filter:blur(12px)] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Strong glass modal surface */}
      <div
        className={`glass-strong animate-modal-in relative z-10 w-full ${maxWidthClass} p-6 sm:p-7`}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          {title && (
            <h2 id="glass-modal-title" className="text-lg font-semibold text-glass">
              {title}
            </h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] border border-white/[0.16] text-white/80 hover:bg-white/[0.16] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="text-glass-muted">{children}</div>
      </div>
    </div>
  );
};
