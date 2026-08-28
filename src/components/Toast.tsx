import React from 'react';
import { useAuth } from '../lib/authContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAuth();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2.5 pointer-events-none">
      {toasts.map(toast => {
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl neo-surface border border-white/10 flex items-start gap-3 shadow-2xl transition-all duration-300 transform translate-y-0 ${
              toast.type === 'success'
                ? 'border-l-4 border-emerald-500'
                : toast.type === 'error'
                ? 'border-l-4 border-rose-500'
                : 'border-l-4 border-[#D4AF37]'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />}

            <div className="flex-1 text-sm font-medium text-[#F5F5F5] break-word-safe">
              {toast.message}
            </div>

            <button
              onClick={() => dismissToast(toast.id)}
              className="text-[#737373] hover:text-[#F5F5F5] p-1 rounded-lg neo-btn-sm"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
