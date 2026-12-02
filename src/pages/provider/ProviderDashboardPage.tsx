import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatPkr, formatTimestamp } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { BookingDoc } from '../../types/dastak';

export function ProviderDashboardPage() {
  const { firebaseUser, providerDoc, providerPrivateDoc } = useAuth();
  const { navigate } = useRouter();
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    const q = query(
      collection(db, 'bookings'),
      where('providerId', '==', firebaseUser.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookingDoc, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setBookings(list);
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );
    return () => unsub();
  }, [firebaseUser]);

  const incomingCount = bookings.filter(
    (b) => b.status === 'Pending Provider Response'
  ).length;
  const activeCount = bookings.filter((b) =>
    ['Confirmed', 'In Progress'].includes(b.status)
  ).length;

  return (
    <div className="space-y-6">
      {/* Verification Status Banner */}
      {providerDoc?.verificationStatus === 'PENDING_VERIFICATION' && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-5 flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-base font-semibold text-amber-900">
              Application Under Verification (Pending Administrator Review)
            </h2>
            <p className="text-sm text-amber-800 mt-1">
              Your provider profile is currently hidden from public searches and cannot
              receive customer booking requests until an administrator reviews your CNIC
              and approves your account.
            </p>
          </div>
        </div>
      )}

      {providerDoc?.verificationStatus === 'REJECTED' && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-base font-semibold text-rose-900">
              Provider Application Rejected
            </h2>
            <p className="text-sm text-rose-800 mt-1">
              Your profile is not visible to customers.
              {providerPrivateDoc?.rejectionReason
                ? ` Rejection Reason: ${providerPrivateDoc.rejectionReason}`
                : ''}
            </p>
          </div>
        </div>
      )}

      {providerDoc?.verificationStatus === 'APPROVED' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>
              Your provider profile is <strong>Approved & Live</strong> in public search
              results.
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/providers/${providerDoc.userId}`)}
            className="text-xs font-medium text-emerald-800 underline cursor-pointer"
          >
            View Public Profile
          </button>
        </div>
      )}

      {/* Real Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Incoming Requests</p>
          <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
            {loading ? '—' : incomingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Active Confirmed Jobs</p>
          <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
            {loading ? '—' : activeCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Completed Jobs Count</p>
          <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
            {providerDoc?.completedJobsCount ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Average Rating</p>
          <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
            {providerDoc && providerDoc.reviewsCount > 0
              ? `${providerDoc.averageRating.toFixed(1)} (${providerDoc.reviewsCount})`
              : '—'}
          </p>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recent Service Requests & Jobs
          </h2>
          <button
            type="button"
            onClick={() => navigate('/provider/requests')}
            className="text-sm font-medium text-[#0D274D] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View Requests</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2].map((n) => (
              <div key={n} className="h-14 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No booking requests received yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {bookings.slice(0, 6).map((b) => (
              <div
                key={b.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-500">
                      {b.bookingCode}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {b.categoryName} · {b.customerName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {b.city} — {b.areaAddress} · {formatTimestamp(b.createdAt)}
                    {b.agreedAmountPkr > 0 ? ` · ${formatPkr(b.agreedAmountPkr)}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusIndicator status={b.status} />
                  <button
                    type="button"
                    onClick={() => navigate(`/provider/bookings/${b.id}`)}
                    className="px-3.5 py-1.5 bg-[#0D274D] text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
