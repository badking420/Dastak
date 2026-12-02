import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { MessageSquare, Star } from 'lucide-react';
import { BookingDetailView } from '../../components/BookingDetailView';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatPkr, formatTimestamp } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { BookingDoc, ConversationDoc, QuotationDoc, ReviewDoc } from '../../types/dastak';

export function CustomerBookingsPage({
  mode = 'bookings',
  bookingId,
}: {
  mode?: 'bookings' | 'quotations' | 'messages' | 'reviews' | 'detail';
  bookingId?: string;
}) {
  const { firebaseUser } = useAuth();
  const { navigate } = useRouter();
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [quotations, setQuotations] = useState<QuotationDoc[]>([]);
  const [conversations, setConversations] = useState<ConversationDoc[]>([]);
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubB = onSnapshot(
      query(collection(db, 'bookings'), where('customerId', '==', firebaseUser.uid)),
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

    const unsubQ = onSnapshot(
      query(collection(db, 'quotations'), where('customerId', '==', firebaseUser.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuotationDoc, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setQuotations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'quotations')
    );

    const unsubC = onSnapshot(
      query(
        collection(db, 'conversations'),
        where('customerId', '==', firebaseUser.uid)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ConversationDoc, 'id'>),
        }));
        list.sort(
          (a, b) => (b.lastMessageAt?.toMillis?.() ?? 0) - (a.lastMessageAt?.toMillis?.() ?? 0)
        );
        setConversations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'conversations')
    );

    const unsubR = onSnapshot(
      query(collection(db, 'reviews'), where('customerId', '==', firebaseUser.uid)),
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

    return () => {
      unsubB();
      unsubQ();
      unsubC();
      unsubR();
    };
  }, [firebaseUser]);

  if (mode === 'detail' && bookingId) {
    return (
      <BookingDetailView
        bookingId={bookingId}
        onBack={() => navigate('/customer/bookings')}
      />
    );
  }

  if (mode === 'quotations') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200">
          <h1 className="font-display text-xl font-bold text-[#0D274D]">
            Custom Quotations Received
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Review custom PKR quotations and open the booking to accept or reject.
          </p>
        </div>

        {quotations.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No quotations received yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {quotations.map((q) => {
              const parent = bookings.find((b) => b.id === q.bookingId);
              return (
                <div
                  key={q.id}
                  className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-base font-bold text-[#0D274D]">
                        {formatPkr(q.amountPkr)}
                      </span>
                      <StatusIndicator status={q.status} />
                    </div>
                    <p className="text-sm font-medium text-slate-900 mt-1">
                      {parent ? `${parent.categoryName} · ${parent.providerName}` : 'Booking'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Estimated Duration: {q.estimatedDuration} · {formatTimestamp(q.createdAt)}
                    </p>
                    <p className="text-sm text-slate-700 mt-2">{q.workScope}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/customer/bookings/${q.bookingId}`)}
                    className="px-4 py-2 bg-[#0D274D] text-white text-xs font-medium rounded-md hover:bg-[#091C38] shrink-0 cursor-pointer"
                  >
                    View Booking & Respond
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'messages') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200">
          <h1 className="font-display text-xl font-bold text-[#0D274D]">
            Booking Messages
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Conversations linked to your service bookings.
          </p>
        </div>
        {conversations.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No conversations started yet. Open any booking to message your provider.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {conversations.map((c) => (
              <div
                key={c.id}
                className="p-5 flex items-center justify-between gap-4 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#0D274D]" />
                    <span>{c.providerName}</span>
                  </p>
                  <p className="text-sm text-slate-600 truncate mt-1">{c.lastMessage}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {formatTimestamp(c.lastMessageAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/customer/bookings/${c.bookingId}`)}
                  className="px-3.5 py-2 bg-[#0D274D] text-white text-xs font-medium rounded-md shrink-0 cursor-pointer"
                >
                  Open Chat
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'reviews') {
    const pendingReviewBookings = bookings.filter(
      (b) => b.status === 'Completed' && !b.hasReview
    );
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200">
            <h1 className="font-display text-xl font-bold text-[#0D274D]">
              Completed Bookings Ready for Review
            </h1>
          </div>
          {pendingReviewBookings.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No completed jobs awaiting your review.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {pendingReviewBookings.map((b) => (
                <div
                  key={b.id}
                  className="p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {b.categoryName} · {b.providerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.bookingCode} · Completed {formatTimestamp(b.completedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/customer/bookings/${b.id}`)}
                    className="px-4 py-2 bg-[#B07D3C] text-white text-xs font-medium rounded-md cursor-pointer"
                  >
                    Write Review
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Reviews Submitted ({reviews.length})
            </h2>
          </div>
          {reviews.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              You have not submitted any reviews yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {reviews.map((r) => (
                <div key={r.id} className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">
                      {r.categoryName}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= r.rating
                              ? 'text-[#B07D3C] fill-[#B07D3C]'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 mt-2">{r.comment}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {formatTimestamp(r.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Default: My Bookings list
  const filtered =
    statusFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  return (
    <div className="bg-white border border-slate-200 rounded-lg">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-[#0D274D]">My Bookings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track status, inspect quotations, chat, and manage bookings
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700"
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

      {loading ? (
        <div className="p-6 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          No bookings match the selected filter.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-slate-500">
                    {b.bookingCode}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {b.categoryName} · {b.providerName}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 truncate">
                  {b.city} — {b.areaAddress} · {b.durationType} ({b.durationDetails})
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {formatTimestamp(b.createdAt)}
                  {b.agreedAmountPkr > 0 ? ` · Agreed: ${formatPkr(b.agreedAmountPkr)}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusIndicator status={b.status} />
                <button
                  type="button"
                  onClick={() => navigate(`/customer/bookings/${b.id}`)}
                  className="px-3.5 py-1.5 bg-[#0D274D] text-white text-xs font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
                >
                  Manage
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
