import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

const ConfirmDialog = ({ open, title = "Confirm deletion", itemLabel, onClose, onConfirm }) => {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const confirm = async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } };
  return <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} className="confirm-dialog">
    <div className="w-[min(calc(100vw-2rem),30rem)] rounded-2xl border border-border bg-surface p-6 text-foreground shadow-2xl">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/40 bg-destructive/10 text-destructive"><AlertTriangle size={20} /></div>
      <h2 className="mt-4 font-display text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-soft">Delete <strong className="text-foreground">{itemLabel}</strong>? This cannot be undone. Items referenced by schedules will be protected by the server.</p>
      <div className="mt-6 flex justify-end gap-3"><Button type="button" variant="outline" onClick={onClose} disabled={busy}>Keep item</Button><Button type="button" variant="destructive" onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button></div>
    </div>
  </dialog>;
};

export default ConfirmDialog;
