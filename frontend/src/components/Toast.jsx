import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const TOAST_STYLES = {
  success: {
    container:
      'border-emerald-200 bg-white text-slate-900 shadow-lg shadow-emerald-500/10 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-slate-100',
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />,
  },
  error: {
    container:
      'border-rose-200 bg-white text-slate-900 shadow-lg shadow-rose-500/10 dark:border-rose-500/30 dark:bg-slate-900 dark:text-slate-100',
    icon: <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />,
  },
  info: {
    container:
      'border-indigo-200 bg-white text-slate-900 shadow-lg shadow-indigo-500/10 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-slate-100',
    icon: <Info className="h-5 w-5 shrink-0 text-indigo-500" />,
  },
};

export default function Toast({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 transition-all duration-200 ${style.container}`}
          >
            {style.icon}
            <div className="min-w-0 flex-1">
              {toast.title && (
                <p className="text-sm font-semibold leading-5">{toast.title}</p>
              )}
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
