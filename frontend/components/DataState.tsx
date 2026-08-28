import { AlertCircle, Loader2 } from "lucide-react";

export function LoadingState() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">
      <Loader2 size={16} className="animate-spin" />
      Loading data...
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-neutral-950 bg-white p-6 text-sm text-neutral-950">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      {message}
    </div>
  );
}
