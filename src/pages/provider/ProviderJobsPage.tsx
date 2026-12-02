import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { MessageSquare, Star } from 'lucide-react';
import { BookingDetailView } from '../../components/BookingDetailView';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatPkr, formatTimestamp } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { BookingDoc, ConversationDoc, ReviewDoc } from '../../types/dastak';

export function ProviderJobsPage({
  mode = 'requests',
  bookingId,
}: {
  mode?: 'requests' | 'jobs' | 'messages' | 'reviews' | 'detail';
  bookingId?: string;
}) {
  const { firebaseUser, providerDoc } = useAuth();
  const { navigate } = useRouter();
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [conversations, setConversations] = useState<ConversationDoc[]>([]);
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubB = onSnapshot(
      query(collection(db, 'bookings'), where('providerId', '==', firebaseUser.uid)),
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

    const unsubC = onSnapshot(
      query(
        collection(db, 'conversations'),
        where('providerId', '==', firebaseUser.uid)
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
      query(
        collection(db, 'reviews'),
        where('providerId', '==', firebaseUser.uid),
        where('isHidden', '==', false)
      ),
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
      unsubC();
      unsubR();
    };
  }, [firebaseUser]);

  if (mode === 'detail' && bookingId) {
    return (
      <BookingDetailView
        bookingId={bookingId}
        onBack={() => navigate('/provider/jobs')}
      />
    );
  }

  if (mode === 'messages') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200">
          <h1 className="font-display text-xl font-bold text-[#0D274D]">
            Customer Messages
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Conversations linked to your incoming and confirmed bookings.
          </p>
        </div>
        {conversations.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No conversations yet.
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
                    <span>{c.customerName}</span>
                  </p>
                  <p className="text-sm text-slate-600 truncate mt-1">{c.lastMessage}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {formatTimestamp(c.lastMessageAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/provider/bookings/${c.bookingId}`)}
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
    return (
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-[#0D274D]">
              Reviews & Ratings Received
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {providerDoc && providerDoc.reviewsCount > 0
                ? `Average: ${providerDoc.averageRating.toFixed(1)} / 5.0 across ${providerDoc.reviewsCount} reviews`
                : 'No customer reviews yet'}
            </p>
          </div>
        </div>
        {reviews.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No reviews submitted yet. Reviews appear once customers rate completed jobs.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {reviews.map((r) => (
              <div key={r.id} className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {r.customerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.categoryName} · {formatTimestamp(r.createdAt)}
                    </p>
                  </div>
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
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const displayed =
    mode === 'requests'
      ? bookings.filter((b) =>
          ['Pending Provider Response', 'Quotation Sent', 'Quotation Rejected'].includes(
            b.status
          )
        )
      : bookings;

  return (
    <div className="bg-white border border-slate-200 rounded-lg">
      <div className="px-6 py-4 border-b border-slate-200">
        <h1 className="font-display text-xl font-bold text-[#0D274D]">
          {mode === 'requests'
            ? 'Incoming Booking Requests & Quotations'
            : 'My Jobs & Booking History'}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {mode === 'requests'
            ? 'Review job descriptions, pictures, and duration requests to send custom PKR quotations or decline.'
            : 'View confirmed jobs, update progress, mark completed, and review past work.'}
        </p>
      </div>

      {loading ? (
        <div className="p-6 space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          {mode === 'requests'
            ? 'No pending incoming requests right now.'
            : 'No jobs in your booking history yet.'}
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {displayed.map((b) => (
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
                    {b.categoryName} · {b.customerName}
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
                  onClick={() => navigate(`/provider/bookings/${b.id}`)}
                  className="px-3.5 py-1.5 bg-[#0D274D] text-white text-xs font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
                >
                  Open Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
