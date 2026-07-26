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
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-deep-700 bg-deep-900 p-5 shadow-xl shadow-black/40">
        <div className="space-y-1">
          <h2 className="font-display text-lg text-sand-200">{title}</h2>
          {message && <p className="text-sm text-sand-200/60">{message}</p>}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-deep-700 py-2 text-sm text-sand-200/70"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 rounded-lg bg-sun-500 py-2 text-sm font-medium text-deep-950"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
