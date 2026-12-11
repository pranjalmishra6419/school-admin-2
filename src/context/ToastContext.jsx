import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message, title) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message: String(message), title }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const api = {
    success: (msg, title = 'Success') => push('success', msg, title),
    error: (msg, title = 'Error') => push('error', msg, title),
    warning: (msg, title = 'Notice') => push('warning', msg, title),
    info: (msg, title = 'Info') => push('info', msg, title),
  };

  useEffect(() => {
    window.__erpToast = api;
    return () => {
      delete window.__erpToast;
    };
  });

  const styles = {
    success: {
      wrap: 'border-emerald-200 bg-white text-slate-900 shadow-lg ring-1 ring-emerald-500/20',
      bar: 'bg-emerald-500',
      icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
    },
    error: {
      wrap: 'border-rose-200 bg-white text-slate-900 shadow-lg ring-1 ring-rose-500/20',
      bar: 'bg-rose-500',
      icon: <XCircle className="h-5 w-5 shrink-0 text-rose-600" />,
    },
    warning: {
      wrap: 'border-amber-200 bg-white text-slate-900 shadow-lg ring-1 ring-amber-500/20',
      bar: 'bg-amber-500',
      icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
    },
    info: {
      wrap: 'border-sky-200 bg-white text-slate-900 shadow-lg ring-1 ring-sky-500/20',
      bar: 'bg-sky-500',
      icon: <Info className="h-5 w-5 shrink-0 text-sky-600" />,
    },
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="no-print fixed right-4 top-4 z-[100] flex w-full max-w-sm flex-col gap-2.5 pointer-events-none">
        {toasts.map((t) => {
          const st = styles[t.type] || styles.info;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border p-3.5 pr-9 transition-all ${st.wrap}`}
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${st.bar}`} />
              <div className="flex items-start gap-2.5 pl-1">
                {st.icon}
                <div className="min-w-0 flex-1">
                  {t.title && <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">{t.title}</div>}
                  <div className="text-sm font-bold text-slate-900">{t.message}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
