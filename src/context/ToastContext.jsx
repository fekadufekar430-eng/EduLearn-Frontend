import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message, duration = 4000) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
    },
    []
  );

  const toast = useMemo(
    () => ({
      success: (msg, duration) => push('success', msg, duration),
      error: (msg, duration) => push('error', msg, duration ?? 5500),
      info: (msg, duration) => push('info', msg, duration),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-5 right-5 z-100 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
        >
          {toasts.map((item) => {
            const styles =
              item.type === 'success'
                ? 'border-emerald-200 bg-white text-slate-900'
                : item.type === 'error'
                  ? 'border-red-200 bg-white text-slate-900'
                  : 'border-slate-200 bg-white text-slate-900';

            const Icon =
              item.type === 'success'
                ? CheckCircle2
                : item.type === 'error'
                  ? AlertCircle
                  : Info;

            const iconColor =
              item.type === 'success'
                ? 'text-emerald-600'
                : item.type === 'error'
                  ? 'text-red-600'
                  : 'text-brand-600';

            return (
              <div
                key={item.id}
                className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs shadow-lg ${styles}`}
              >
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                <p className="flex-1 leading-relaxed font-medium text-slate-800">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}