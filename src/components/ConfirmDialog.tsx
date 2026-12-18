import { Button } from './ui';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    // z-[9999]: Leaflet's own panes/controls use z-index up to 1000 internally,
    // and (since neither .leaflet-container nor our map wrapper sets its own
    // z-index) those escape into the page's root stacking context — a modal
    // needs to clear that by a wide margin to reliably render on top.
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-deep-950/80 p-6 backdrop-blur-sm">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="w-full max-w-sm space-y-5 rounded-card bg-surface p-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          {message && <p className="text-sm text-ink-muted">{message}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} className="flex-1">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
