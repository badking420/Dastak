import { Lock, ShieldCheck } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { formatTimestamp } from '../../lib/constants';

export function ProviderVerificationPage() {
  const { providerDoc, providerPrivateDoc } = useAuth();

  if (!providerDoc) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-[#0D274D]" />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0D274D]">
              Verification Status
            </h1>
            <p className="text-sm text-slate-600">
              Administrator review of your identity and service credentials
            </p>
          </div>
        </div>
        <StatusIndicator status={providerDoc.verificationStatus} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-md">
          <p className="text-xs text-slate-500">Current Verification Status</p>
          <p className="font-semibold text-slate-900 mt-1">
            {providerDoc.verificationStatus.replace('_', ' ')}
          </p>
        </div>
        <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-md">
          <p className="text-xs text-slate-500">Account Standing</p>
          <p className="font-semibold text-slate-900 mt-1">
            {providerDoc.accountStatus}
          </p>
        </div>
      </div>

      <div className="p-4 border border-slate-200 rounded-md flex items-start gap-3 text-sm text-slate-700">
        <Lock className="w-4 h-4 text-[#0D274D] shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-slate-900">
            Submitted CNIC: <span className="font-mono-tabular">{providerPrivateDoc?.cnicNumber}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Your CNIC is isolated in the verification vault and accessible solely to
            authorized DASTAK administrators. It is never displayed on your public
            profile.
          </p>
        </div>
      </div>

      {providerDoc.verificationStatus === 'REJECTED' && (
        <div className="p-5 bg-rose-50 border border-rose-200 rounded-md space-y-1">
          <p className="text-sm font-semibold text-rose-900">Rejection Reason</p>
          <p className="text-sm text-rose-800">
            {providerPrivateDoc?.rejectionReason ||
              'No specific reason provided by the reviewing administrator.'}
          </p>
          {providerPrivateDoc?.reviewedAt && (
            <p className="text-xs text-rose-700 pt-1">
              Reviewed on {formatTimestamp(providerPrivateDoc.reviewedAt)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
