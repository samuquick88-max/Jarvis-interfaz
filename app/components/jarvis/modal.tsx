import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";

export function Modal({
  open,
  onClose,
  title,
  layoutId,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  layoutId?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])') ?? []).filter((n) => !n.hasAttribute("disabled"));
    (focusables()[0] ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            layoutId={layoutId}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            transition={layoutId ? { type: "spring", stiffness: 380, damping: 36 } : { duration: 0.2 }}
            initial={layoutId ? undefined : { opacity: 0, y: 16 }}
            animate={layoutId ? undefined : { opacity: 1, y: 0 }}
            exit={layoutId ? undefined : { opacity: 0, y: 16 }}
            style={{ borderRadius: 16 }}
            className={`relative max-h-[88dvh] w-full overflow-y-auto border border-white/10 bg-[hsl(240_5%_9%)] p-5 shadow-2xl outline-none ${wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}
          >
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, delay: 0.08 }}>
              {children}
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open, title, body, confirmLabel, onConfirm, onClose,
}: {
  open: boolean; title: string; body: string; confirmLabel: string; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="rounded-lg border border-white/10 px-3 py-1.5 text-sm hover:bg-white/5">Cancelar</button>
        <button onClick={() => { onConfirm(); onClose(); }} className="rounded-lg bg-destructive px-3 py-1.5 text-sm font-medium text-destructive-foreground hover:opacity-90">{confirmLabel}</button>
      </div>
    </Modal>
  );
}
