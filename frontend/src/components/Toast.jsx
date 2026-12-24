import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useEffect } from 'react';

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 dark:bg-slate-700 text-white pl-4 pr-3 py-3 rounded-lg shadow-lg max-w-sm">
      <Icon className={`w-5 h-5 shrink-0 ${isError ? 'text-red-400' : 'text-emerald-400'}`} />
      <p className="text-sm flex-1">{toast.message}</p>
      <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export default Toast;
