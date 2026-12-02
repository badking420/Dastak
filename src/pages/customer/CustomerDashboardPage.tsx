import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { ArrowRight, PlusCircle, Search } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatPkr, formatTimestamp } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { BookingDoc } from '../../types/dastak';

export function CustomerDashboardPage() {
  const { firebaseUser, customerDoc } = useAuth();
  const { navigate } = useRouter();
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    const q = query(
      collection(db, 'bookings'),
      where('customerId', '==', firebaseUser.uid)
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
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'bookings');
      }
    );
    return () => unsub();
  }, [firebaseUser]);

  const quotationPendingCount = bookings.filter(
    (b) => b.status === 'Quotation Sent'
  ).length;
  const activeCount = bookings.filter((b) =>
    ['Confirmed', 'In Progress'].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Welcome, {customerDoc?.fullName || 'Customer'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse verified providers, submit service requests, review custom PKR
            quotations, and track your bookings.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/providers')}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-slate-800 text-sm font-medium rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Find Providers</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/customer/book')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Real Firestore Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Bookings', value: bookings.length },
          { label: 'Quotations Awaiting Review', value: quotationPendingCount },
          { label: 'Active Confirmed Jobs', value: activeCount },
          { label: 'Completed Jobs', value: completedCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-slate-200 rounded-lg p-5"
          >
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
              {loading ? '—' : stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recent Service Bookings
          </h2>
          <button
            type="button"
            onClick={() => navigate('/customer/bookings')}
            className="text-sm font-medium text-[#0D274D] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View All</span>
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
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No bookings yet</p>
            <p className="text-sm text-slate-600 mt-1">
              Find an approved service provider in your city and submit your first
              work request.
            </p>
            <button
              type="button"
              onClick={() => navigate('/providers')}
              className="mt-4 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
            >
              Browse Service Providers
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {bookings.slice(0, 5).map((b) => (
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
                      {b.categoryName} · {b.providerName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {b.city} · {formatTimestamp(b.createdAt)}
                    {b.agreedAmountPkr > 0 ? ` · ${formatPkr(b.agreedAmountPkr)}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusIndicator status={b.status} />
                  <button
                    type="button"
                    onClick={() => navigate(`/customer/bookings/${b.id}`)}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md hover:bg-white cursor-pointer"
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
