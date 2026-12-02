import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  PlayCircle,
  XCircle,
} from 'lucide-react';

export function StatusIndicator({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  let colorClass = 'text-slate-700 bg-slate-100 border-slate-200';
  let Icon = Clock;
  let label = status;

  if (
    normalized === 'CONFIRMED' ||
    normalized === 'APPROVED' ||
    normalized === 'ACTIVE' ||
    normalized === 'ACCEPTED' ||
    normalized === 'COMPLETED'
  ) {
    colorClass = 'text-emerald-800 bg-emerald-50 border-emerald-200';
    Icon = CheckCircle2;
  } else if (
    normalized === 'PENDING PROVIDER RESPONSE' ||
    normalized === 'PENDING_VERIFICATION' ||
    normalized === 'QUOTATION SENT' ||
    normalized === 'SENT'
  ) {
    colorClass = 'text-amber-800 bg-amber-50 border-amber-200';
    Icon = normalized.includes('QUOTATION') || normalized === 'SENT' ? FileText : Clock;
  } else if (normalized === 'IN PROGRESS') {
    colorClass = 'text-sky-800 bg-sky-50 border-sky-200';
    Icon = PlayCircle;
  } else if (
    normalized === 'DECLINED' ||
    normalized === 'REJECTED' ||
    normalized === 'QUOTATION REJECTED' ||
    normalized === 'CANCELLED' ||
    normalized === 'SUSPENDED' ||
    normalized === 'DEACTIVATED'
  ) {
    colorClass = 'text-rose-800 bg-rose-50 border-rose-200';
    Icon = normalized === 'SUSPENDED' ? AlertTriangle : XCircle;
  }

  if (normalized === 'PENDING_VERIFICATION') label = 'Pending Verification';
  if (normalized === 'APPROVED') label = 'Approved';
  if (normalized === 'REJECTED') label = 'Rejected';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border rounded whitespace-nowrap shrink-0 ${colorClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
