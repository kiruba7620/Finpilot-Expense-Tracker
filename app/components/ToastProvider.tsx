"use client";

import {
  createContext,
  FormEvent,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

type ToastType = "success" | "error" | "info";

type Toast = {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
};

type ToastContextValue = {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  confirm: (title: string, message: string, confirmLabel?: string) => Promise<boolean>;
};

type Confirmation = {
  title: string;
  message: string;
  confirmLabel: string;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}

export function useFormValidationToast() {
  const toast = useToast();
  const lastShown = useRef(0);

  return useCallback((event: FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (form.checkValidity()) return true;

    event.preventDefault();
    const now = Date.now();
    const invalidField = form.querySelector(":invalid") as HTMLInputElement | null;

    if (now - lastShown.current >= 600) {
      lastShown.current = now;
      toast.error(
        "Check the form",
        invalidField?.validationMessage || "Please correct the highlighted fields.",
      );
    }

    invalidField?.focus();
    return false;
  }, [toast]);
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const confirmationResolver = useRef<((confirmed: boolean) => void) | null>(null);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((type: ToastType, title: string, message?: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, type, title, message }]);
    window.setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);

  const closeConfirmation = useCallback((confirmed: boolean) => {
    confirmationResolver.current?.(confirmed);
    confirmationResolver.current = null;
    setConfirmation(null);
  }, []);

  const askConfirmation = useCallback(
    (title: string, message: string, confirmLabel = "Confirm") =>
      new Promise<boolean>((resolve) => {
        confirmationResolver.current?.(false);
        confirmationResolver.current = resolve;
        setConfirmation({ title, message, confirmLabel });
      }),
    [],
  );

  const value = useMemo<ToastContextValue>(() => ({
    success: (title, message) => show("success", title, message),
    error: (title, message) => show("error", title, message),
    info: (title, message) => show("info", title, message),
    confirm: askConfirmation,
  }), [askConfirmation, show]);

  const styles: Record<ToastType, string> = {
    success: "border-emerald-200 bg-emerald-950",
    error: "border-red-300 bg-slate-950",
    info: "border-sky-300 bg-slate-950",
  };

  const icons: Record<ToastType, string> = {
    success: "✓",
    error: "!",
    info: "i",
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-white shadow-xl ${styles[toast.type]}`}
          >
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${toast.type === "success" ? "bg-emerald-400 text-emerald-950" : toast.type === "error" ? "bg-red-500" : "bg-sky-400 text-sky-950"}`}>
              {icons[toast.type]}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{toast.title}</p>
              {toast.message && <p className="mt-1 text-xs leading-5 text-slate-300">{toast.message}</p>}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(toast.id)}
              className="-mr-1 px-1 text-lg leading-none text-slate-400 hover:text-white"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      {confirmation && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeConfirmation(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-message"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-xl font-bold text-red-600">
              !
            </div>
            <h2 id="confirmation-title" className="mt-4 text-lg font-bold text-slate-950">
              {confirmation.title}
            </h2>
            <p id="confirmation-message" className="mt-2 text-sm leading-6 text-slate-600">
              {confirmation.message}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => closeConfirmation(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => closeConfirmation(true)}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                {confirmation.confirmLabel}
              </button>
            </div>
          </section>
        </div>
      )}
    </ToastContext.Provider>
  );
}
