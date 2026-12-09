import { useEffect, useRef } from "react";
import { X } from "lucide-react";

const Drawer = ({ open, title, description, onClose, children, width = "" }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    return undefined;
  }, [open]);

  const closeOnBackdrop = (event) => {
    if (event.target === dialogRef.current) onClose();
  };

  return (
    <dialog ref={dialogRef} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={closeOnBackdrop} aria-labelledby="drawer-title" className={`drawer-dialog ${width}`}>
      <section className="drawer-panel">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-5 border-b border-border bg-surface/95 px-6 py-5 backdrop-blur">
          <div><p className="eyebrow">Builder</p><h2 id="drawer-title" className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">{title}</h2>{description && <p className="mt-1 text-sm text-soft">{description}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close drawer" className="focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-raised text-soft hover:text-foreground"><X aria-hidden="true" /></button>
        </header>
        <div className="p-5 sm:p-7">{children}</div>
      </section>
    </dialog>
  );
};

export default Drawer;
