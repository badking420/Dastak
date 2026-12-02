import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Eye, EyeOff, Star, Trash2 } from 'lucide-react';
import { BookingDetailView } from '../../components/BookingDetailView';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatPkr, formatTimestamp } from '../../lib/constants';
import {
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
} from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminLogs';
import type { BookingDoc, ReviewDoc } from '../../types/dastak';

export function AdminBookingsReviewsPage({
  mode,
  bookingId,
}: {
  mode: 'bookings' | 'booking-detail' | 'reviews';
  bookingId?: string;
}) {
  const { firebaseUser, isOwner } = useAuth();
  const { navigate } = useRouter();
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'reviews') {
      const unsub = onSnapshot(
        collection(db, 'reviews'),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ReviewDoc, 'id'>),
          }));
          list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
          setReviews(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
      );
      return () => unsub();
    }

    const unsub = onSnapshot(
      collection(db, 'bookings'),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookingDoc, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );
    return () => unsub();
  }, [mode]);

  if (mode === 'booking-detail' && bookingId) {
    return (
      <BookingDetailView
        bookingId={bookingId}
        onBack={() => navigate('/admin/bookings')}
      />
    );
  }

  const recalcProviderRating = async (providerId: string) => {
    const snap = await getDocs(
      query(
        collection(db, 'reviews'),
        where('providerId', '==', providerId),
        where('isHidden', '==', false)
      )
    );
    const visible = snap.docs.map((d) => d.data() as ReviewDoc);
    const count = visible.length;
    const avg =
      count > 0
        ? Number(
            (visible.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(2)
          )
        : 0;
    await updateDoc(doc(db, 'providers', providerId), {
      averageRating: avg,
      reviewsCount: count,
      updatedAt: serverTimestamp(),
    });
  };

  const handleToggleHideReview = async (rev: ReviewDoc) => {
    if (!firebaseUser) return;
    setBusyId(rev.id);
    setFeedback('');
    setError('');
    try {
      const nextHidden = !rev.isHidden;
      await updateDoc(doc(db, 'reviews', rev.id), {
        isHidden: nextHidden,
        moderationNote: nextHidden
          ? 'Hidden by administrator moderation.'
          : 'Restored by administrator.',
        updatedAt: serverTimestamp(),
      });
      await recalcProviderRating(rev.providerId);
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'REVIEW_MODERATED',
        targetType: 'review',
        targetId: rev.id,
        summary: `${nextHidden ? 'Hid' : 'Unhid'} review on booking ${rev.bookingId}.`,
      });
      setFeedback(`Review ${nextHidden ? 'hidden' : 'restored'}.`);
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.UPDATE, `reviews/${rev.id}`));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReview = async (rev: ReviewDoc) => {
    if (!firebaseUser) return;
    setBusyId(rev.id);
    setFeedback('');
    setError('');
    try {
      await deleteDoc(doc(db, 'reviews', rev.id));
      await recalcProviderRating(rev.providerId);
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'REVIEW_DELETED',
        targetType: 'review',
        targetId: rev.id,
        summary: `Removed review on booking ${rev.bookingId} (${rev.customerName}).`,
      });
      setFeedback('Review removed and provider rating recalculated.');
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.DELETE, `reviews/${rev.id}`));
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminCancelBooking = async (b: BookingDoc) => {
    if (!firebaseUser) return;
    setBusyId(b.id);
    setFeedback('');
    setError('');
    try {
      await updateDoc(doc(db, 'bookings', b.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'BOOKING_UPDATED',
        targetType: 'booking',
        targetId: b.id,
        summary: `Cancelled booking ${b.bookingCode} (${b.customerName} -> ${b.providerName}).`,
      });
      setFeedback(`Booking ${b.bookingCode} marked Cancelled.`);
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.UPDATE, `bookings/${b.id}`));
    } finally {
      setBusyId(null);
    }
  };

  if (mode === 'reviews') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Reviews Moderation ({reviews.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Hide inappropriate reviews or remove them only when justified. Provider
            average ratings recalculate automatically.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}
        {feedback && (
          <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {feedback}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {reviews.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No customer reviews submitted yet.
            </div>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-slate-900">
                      {r.customerName}
                    </span>
                    <span className="text-xs text-slate-500">· {r.categoryName}</span>
                    {r.isHidden && (
                      <span className="text-xs font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= r.rating
                            ? 'text-[#B07D3C] fill-[#B07D3C]'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                    <span className="text-xs text-slate-500 ml-2">
                      {formatTimestamp(r.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mt-2">{r.comment}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleToggleHideReview(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-xs font-medium rounded hover:bg-slate-50 cursor-pointer"
                  >
                    {r.isHidden ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Unhide</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => handleDeleteReview(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-300 text-rose-700 text-xs font-medium rounded hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const filtered =
    statusFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Booking Management ({bookings.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect all marketplace bookings, quotations, and statuses.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
        >
          <option value="ALL">All Statuses</option>
          {[
            'Pending Provider Response',
            'Quotation Sent',
            'Quotation Rejected',
            'Confirmed',
            'In Progress',
            'Completed',
            'Declined',
            'Cancelled',
          ].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No bookings found for this filter.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Customer & Provider</th>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono-tabular text-xs font-semibold">
                    {b.bookingCode}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">
                      {b.customerName} &rarr; {b.providerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.city} · {formatTimestamp(b.createdAt)}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">{b.categoryName}</td>
                  <td className="py-3 px-4 font-mono-tabular text-xs">
                    {b.agreedAmountPkr > 0 ? formatPkr(b.agreedAmountPkr) : 'Pending quote'}
                  </td>
                  <td className="py-3 px-4">
                    <StatusIndicator status={b.status} />
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/bookings/${b.id}`)}
                      className="px-3 py-1 bg-[#0D274D] text-white text-xs rounded cursor-pointer"
                    >
                      Inspect
                    </button>
                    {!['Completed', 'Cancelled', 'Declined'].includes(b.status) && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleAdminCancelBooking(b)}
                        className="px-2.5 py-1 border border-rose-300 text-rose-700 text-xs rounded hover:bg-rose-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
