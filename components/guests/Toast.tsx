"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ToastState = { message: string; type: "success" | "error" } | null;

export function useToast(duration = 4000) {
  const [toast, setToast] = useState<ToastState>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ message, type });
      timer.current = setTimeout(() => setToast(null), duration);
    },
    [duration]
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { toast, showToast };
}

export function Toast({ toast }: { toast: ToastState }) {
  if (!toast) return null;
  const success = toast.type === "success";
  return (
    <div className="fixed top-24 right-6 z-[60] toast-enter max-w-sm" role="status" aria-live="polite">
      <div
        className={`flex items-start gap-3 px-5 py-3.5 rounded-xl shadow-lg border bg-[#FDFBF7] text-[#3A3F44] ${
          success ? "border-[#A8B39B]/50" : "border-[#B5657A]/50"
        }`}
      >
        {success ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A8B39B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B5657A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
        )}
        <span className="font-medium text-sm font-body">{toast.message}</span>
      </div>
    </div>
  );
}
