import { Loader2 } from 'lucide-react';

export default function Spinner({ label, size = 22 }) {
  return (
    <div className="flex flex-col items-center gap-3 text-slate-400">
      <Loader2 size={size} className="animate-spin text-brand-400" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
}
