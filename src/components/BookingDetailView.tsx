import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Star,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { StatusIndicator } from './StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from '../contexts/RouterContext';
import {
  formatPkr,
  formatTimestamp,
  formatWhatsAppNumber,
} from '../lib/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
} from '../lib/firebase';
import {
  fetchAuthorizedBookingImages,
  type AuthorizedBookingImage,
} from '../lib/imageStorage';
import { clampString } from '../lib/validation';
import type {
  BookingContactDoc,
  BookingDoc,
  MessageDoc,
  ProviderDoc,
  QuotationDoc,
  ReviewDoc,
} from '../types/dastak';

interface BookingDetailViewProps {
  bookingId: string;
  onBack: () => void;
}

export function BookingDetailView({ bookingId, onBack }: BookingDetailViewProps) {
  const {
    firebaseUser,
    isAdmin,
    customerDoc,
    providerPrivateDoc,
  } = useAuth();
  const { search } = useRouter();
  const showImageNotice = new URLSearchParams(search).get('imageNotice') === '1';

  const [booking, setBooking] = useState<BookingDoc | null>(null);
  const [quotations, setQuotations] = useState<QuotationDoc[]>([]);
  const [messages, setMessages] = useState<MessageDoc[]>([]);
  const [review, setReview] = useState<ReviewDoc | null>(null);
  const [counterpartyPhone, setCounterpartyPhone] = useState<string | null>(null);
  const [authorizedImages, setAuthorizedImages] = useState<AuthorizedBookingImage[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [previewImage, setPreviewImage] = useState<AuthorizedBookingImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  // Provider Quotation Form State
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteDuration, setQuoteDuration] = useState('');
  const [quoteScope, setQuoteScope] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Provider Decline State
  const [showDeclineForm, setShowDeclineForm] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  // Chat State
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Review Form State
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Subscribe to booking
  useEffect(() => {
    const ref = doc(db, 'bookings', bookingId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setBooking({
            id: snap.id,
            ...(snap.data() as Omit<BookingDoc, 'id'>),
          });
        } else {
          setBooking(null);
        }
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `bookings/${bookingId}`);
      }
    );
    return () => unsub();
  }, [bookingId]);

  // Subscribe to quotations for this booking
  useEffect(() => {
    const q = query(
      collection(db, 'quotations'),
      where('bookingId', '==', bookingId)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuotationDoc, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setQuotations(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'quotations');
      }
    );
    return () => unsub();
  }, [bookingId]);

  // Subscribe to chat messages
  useEffect(() => {
    const q = query(
      collection(db, 'conversations', bookingId, 'messages'),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MessageDoc, 'id'>),
        }));
        setMessages(list);
        if (list.length > 0) {
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }
      },
      (err) => {
        // Conversation subcollection may be empty initially; handle real permission errors
        if (err.message.includes('permission')) {
          handleFirestoreError(
            err,
            OperationType.LIST,
            `conversations/${bookingId}/messages`
          );
        }
      }
    );
    return () => unsub();
  }, [bookingId]);

  // Fetch review if booking hasReview
  useEffect(() => {
    if (!booking?.hasReview) {
      setReview(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'reviews', bookingId),
      (snap) => {
        if (snap.exists()) {
          setReview({
            id: snap.id,
            ...(snap.data() as Omit<ReviewDoc, 'id'>),
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `reviews/${bookingId}`);
      }
    );
    return () => unsub();
  }, [booking?.hasReview, bookingId]);

  // Contact Details Privacy Rule: reveal ONLY when status is Confirmed, In Progress, or Completed
  useEffect(() => {
    if (!booking || !firebaseUser) {
      setCounterpartyPhone(null);
      return;
    }
    const isConfirmedOrLater = ['Confirmed', 'In Progress', 'Completed'].includes(
      booking.status
    );
    if (!isConfirmedOrLater) {
      setCounterpartyPhone(null);
      return;
    }

    let cancelled = false;
    async function loadContact() {
      if (!booking || !firebaseUser) return;
      const targetRole =
        firebaseUser.uid === booking.customerId ? 'provider' : 'customer';
      try {
        const snap = await getDoc(
          doc(db, 'bookings', bookingId, 'contacts', targetRole)
        );
        if (!cancelled && snap.exists()) {
          const data = snap.data() as BookingContactDoc;
          setCounterpartyPhone(data.phone);
        }
      } catch {
        if (!cancelled) setCounterpartyPhone(null);
      }

      // Ensure own contact record is synced if provider opened a confirmed booking
      if (
        firebaseUser.uid === booking.providerId &&
        providerPrivateDoc?.mobileNumber
      ) {
        try {
          await setDoc(
            doc(db, 'bookings', bookingId, 'contacts', 'provider'),
            {
              userId: firebaseUser.uid,
              bookingId,
              phone: providerPrivateDoc.mobileNumber,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
          // Ignore if already written
        }
      }
    }
    void loadContact();
    return () => {
      cancelled = true;
    };
  }, [booking, bookingId, firebaseUser, providerPrivateDoc?.mobileNumber]);

  const pictureRefsKey = booking?.pictureUrls?.join('|') || '';
  const pictureRefs = useMemo(
    () => (pictureRefsKey ? pictureRefsKey.split('|') : []),
    [pictureRefsKey]
  );

  useEffect(() => {
    if (pictureRefs.length === 0) {
      setAuthorizedImages([]);
      setLoadingImages(false);
      return;
    }

    let cancelled = false;
    setLoadingImages(true);
    void fetchAuthorizedBookingImages(bookingId, pictureRefs)
      .then((imgs) => {
        if (!cancelled) {
          setAuthorizedImages(imgs);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingImages(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId, pictureRefs]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 animate-pulse h-80" />
    );
  }

  if (!booking) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Booking Not Found
        </h2>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const isCustomerOwner = firebaseUser?.uid === booking.customerId;
  const isProviderOwner = firebaseUser?.uid === booking.providerId;
  const isConfirmedOrLater = ['Confirmed', 'In Progress', 'Completed'].includes(
    booking.status
  );
  const activeQuote =
    quotations.find((q) => q.id === booking.activeQuotationId) ||
    quotations.find((q) => q.status === 'Sent') ||
    null;

  // Provider: Decline Booking
  const handleDeclineBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isProviderOwner) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'Declined',
        declineReason: clampString(declineReason || 'Unavailable for this job.', 500),
        updatedAt: serverTimestamp(),
      });
      setShowDeclineForm(false);
      setActionSuccess('Booking request declined.');
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  // Provider: Send Custom Quotation
  const handleSendQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isProviderOwner || !firebaseUser) return;
    setActionError('');
    setActionSuccess('');

    const parsedAmount = Number(quoteAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setActionError('Enter a valid positive quotation amount in PKR.');
      return;
    }
    if (quoteDuration.trim().length < 2) {
      setActionError('Specify an estimated job duration.');
      return;
    }
    if (quoteScope.trim().length < 5) {
      setActionError('Describe the work scope (at least 5 characters).');
      return;
    }

    setBusy(true);
    try {
      // Server-side validation
      const token = await auth.currentUser?.getIdToken();
      const resp = await fetch('/api/validate/quotation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amountPkr: parsedAmount,
          estimatedDuration: quoteDuration,
          workScope: quoteScope,
          additionalNotes: quoteNotes,
        }),
      });
      if (!resp.ok) {
        const errJson = (await resp.json().catch(() => ({}))) as {
          errors?: Record<string, string>;
          error?: string;
        };
        const msg = errJson.errors
          ? Object.values(errJson.errors)[0]
          : errJson.error || 'Quotation validation failed.';
        setActionError(msg);
        setBusy(false);
        return;
      }

      const quoteRef = doc(collection(db, 'quotations'));
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(quoteRef, {
        bookingId,
        customerId: booking.customerId,
        providerId: booking.providerId,
        amountPkr: Math.round(parsedAmount),
        currency: 'PKR',
        estimatedDuration: clampString(quoteDuration, 200),
        workScope: clampString(quoteScope, 1500),
        additionalNotes: clampString(quoteNotes, 1000),
        status: 'Sent',
        createdAt: now,
        updatedAt: now,
      });

      batch.update(doc(db, 'bookings', bookingId), {
        status: 'Quotation Sent',
        activeQuotationId: quoteRef.id,
        updatedAt: now,
      });

      if (providerPrivateDoc?.mobileNumber) {
        batch.set(doc(db, 'bookings', bookingId, 'contacts', 'provider'), {
          userId: firebaseUser.uid,
          bookingId,
          phone: providerPrivateDoc.mobileNumber,
          updatedAt: now,
        });
      }

      await batch.commit();
      setShowQuoteForm(false);
      setQuoteAmount('');
      setQuoteDuration('');
      setQuoteScope('');
      setQuoteNotes('');
      setActionSuccess(
        'Custom PKR quotation sent. Waiting for customer acceptance before booking is confirmed.'
      );
    } catch (err) {
      setActionError(reportFirestoreError(err, OperationType.WRITE, 'quotations'));
    } finally {
      setBusy(false);
    }
  };

  // Customer: Accept Quotation -> Confirmed
  const handleAcceptQuotation = async (quote: QuotationDoc) => {
    if (!isCustomerOwner || !firebaseUser) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'quotations', quote.id), {
        status: 'Accepted',
        updatedAt: now,
      });

      batch.update(doc(db, 'bookings', bookingId), {
        status: 'Confirmed',
        agreedAmountPkr: quote.amountPkr,
        agreedDuration: quote.estimatedDuration,
        updatedAt: now,
      });

      if (customerDoc?.mobileNumber) {
        batch.set(doc(db, 'bookings', bookingId, 'contacts', 'customer'), {
          userId: firebaseUser.uid,
          bookingId,
          phone: customerDoc.mobileNumber,
          updatedAt: now,
        });
      }

      await batch.commit();
      setActionSuccess(
        'Quotation accepted! Your booking is now Confirmed and contact details are unlocked.'
      );
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  // Customer: Reject Quotation
  const handleRejectQuotation = async (quote: QuotationDoc) => {
    if (!isCustomerOwner) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();
      batch.update(doc(db, 'quotations', quote.id), {
        status: 'Rejected',
        updatedAt: now,
      });
      batch.update(doc(db, 'bookings', bookingId), {
        status: 'Quotation Rejected',
        updatedAt: now,
      });
      await batch.commit();
      setActionSuccess(
        'Quotation rejected. Booking remains unconfirmed; you may message the provider or submit another request.'
      );
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  // Customer: Cancel Booking
  const handleCancelBooking = async () => {
    if (!isCustomerOwner) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      setActionSuccess('Booking cancelled.');
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  // Provider: Update Job Progress (In Progress / Completed)
  const handleStartJob = async () => {
    if (!isProviderOwner) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'In Progress',
        updatedAt: serverTimestamp(),
      });
      setActionSuccess('Job status updated to In Progress.');
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteJob = async () => {
    if (!isProviderOwner) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      const provSnap = await getDoc(doc(db, 'providers', booking.providerId));
      const provData = provSnap.data() as ProviderDoc | undefined;
      const currentCompleted = provData?.completedJobsCount || 0;

      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'bookings', bookingId), {
        status: 'Completed',
        completedAt: now,
        updatedAt: now,
      });

      batch.update(doc(db, 'providers', booking.providerId), {
        completedJobsCount: currentCompleted + 1,
        lastCompletedBookingId: bookingId,
        updatedAt: now,
      });

      await batch.commit();
      setActionSuccess(
        'Job marked as Completed! Remember to collect the agreed cash amount directly from the customer.'
      );
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  // Customer: Submit Review (Once per completed booking)
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCustomerOwner || !firebaseUser) return;
    setActionError('');
    setActionSuccess('');

    if (rating < 1 || rating > 5) {
      setActionError('Select a rating between 1 and 5 stars.');
      return;
    }
    if (reviewComment.trim().length < 3) {
      setActionError('Please enter written feedback (at least 3 characters).');
      return;
    }

    setBusy(true);
    try {
      const provSnap = await getDoc(doc(db, 'providers', booking.providerId));
      const provData = provSnap.data() as ProviderDoc;
      const prevCount = provData?.reviewsCount || 0;
      const prevAvg = provData?.averageRating || 0;
      const newCount = prevCount + 1;
      const newAvg = Number(((prevAvg * prevCount + rating) / newCount).toFixed(2));

      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'reviews', bookingId), {
        bookingId,
        customerId: booking.customerId,
        customerName: booking.customerName,
        providerId: booking.providerId,
        categoryName: booking.categoryName,
        rating,
        comment: clampString(reviewComment, 1500),
        isHidden: false,
        createdAt: now,
        updatedAt: now,
      });

      batch.update(doc(db, 'bookings', bookingId), {
        hasReview: true,
        updatedAt: now,
      });

      batch.update(doc(db, 'providers', booking.providerId), {
        averageRating: newAvg,
        reviewsCount: newCount,
        lastReviewedBookingId: bookingId,
        updatedAt: now,
      });

      await batch.commit();
      setReviewComment('');
      setActionSuccess('Thank you! Your review has been published.');
    } catch (err) {
      setActionError(
        reportFirestoreError(err, OperationType.WRITE, `reviews/${bookingId}`)
      );
    } finally {
      setBusy(false);
    }
  };

  // In-App Chat: Send Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || (!isCustomerOwner && !isProviderOwner)) return;
    const trimmed = chatText.trim();
    if (!trimmed) return;

    setSendingMsg(true);
    setActionError('');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();
      const convRef = doc(db, 'conversations', bookingId);
      const convSnap = await getDoc(convRef);

      const senderName = isCustomerOwner
        ? booking.customerName
        : booking.providerName;
      const senderRole = isCustomerOwner ? 'customer' : 'provider';

      if (!convSnap.exists()) {
        batch.set(convRef, {
          bookingId,
          customerId: booking.customerId,
          providerId: booking.providerId,
          customerName: booking.customerName,
          providerName: booking.providerName,
          lastMessage: clampString(trimmed, 500),
          lastSenderId: firebaseUser.uid,
          lastMessageAt: now,
          createdAt: now,
          updatedAt: now,
        });
      } else {
        batch.update(convRef, {
          lastMessage: clampString(trimmed, 500),
          lastSenderId: firebaseUser.uid,
          lastMessageAt: now,
          updatedAt: now,
        });
      }

      const msgRef = doc(collection(db, 'conversations', bookingId, 'messages'));
      batch.set(msgRef, {
        bookingId,
        customerId: booking.customerId,
        providerId: booking.providerId,
        senderId: firebaseUser.uid,
        senderName,
        senderRole,
        text: clampString(trimmed, 2000),
        createdAt: now,
      });

      await batch.commit();
      setChatText('');
    } catch (err) {
      setActionError(
        reportFirestoreError(
          err,
          OperationType.WRITE,
          `conversations/${bookingId}/messages`
        )
      );
    } finally {
      setSendingMsg(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0D274D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Bookings</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-sm font-semibold text-slate-700">
            {booking.bookingCode}
          </span>
          <StatusIndicator status={booking.status} />
        </div>
      </div>

      {showImageNotice && (
        <div className="p-3.5 rounded-md bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Your booking request was submitted, though optional job pictures could not be
          attached right now. You may share details through booking messages.
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {actionSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Booking Specs, Quotations & Actions */}
        <div className="lg:col-span-7 space-y-6">
          {/* Job Details Card */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-[#B07D3C]">
                  {booking.categoryName}
                </p>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {isCustomerOwner
                    ? `Provider: ${booking.providerName}`
                    : isProviderOwner
                      ? `Customer: ${booking.customerName}`
                      : `${booking.customerName} -> ${booking.providerName}`}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Submitted {formatTimestamp(booking.createdAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Payment Method</p>
                <p className="text-sm font-medium text-slate-800 flex items-center gap-1 justify-end mt-0.5">
                  <Wallet className="w-4 h-4 text-[#0D274D]" />
                  {booking.paymentMethod}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Service Location
                </p>
                <p className="text-slate-900 mt-1">
                  {booking.city} — {booking.areaAddress}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Requested Duration
                </p>
                <p className="text-slate-900 mt-1">
                  {booking.durationType} ({booking.durationDetails})
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                Problem / Work Description
              </p>
              <p className="text-sm text-slate-800 mt-1 leading-relaxed whitespace-pre-line">
                {booking.workDescription}
              </p>
            </div>

            {booking.additionalInstructions && (
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Additional Instructions
                </p>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-line">
                  {booking.additionalInstructions}
                </p>
              </div>
            )}

            {booking.declineReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-md">
                <p className="text-xs font-semibold text-rose-800">Decline Reason</p>
                <p className="text-sm text-rose-700 mt-0.5">{booking.declineReason}</p>
              </div>
            )}

            {booking.pictureUrls && booking.pictureUrls.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#0D274D]" />
                  <span>
                    Private Job Pictures ({booking.pictureUrls.length})
                  </span>
                </p>
                {loadingImages ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {booking.pictureUrls.map((refKey) => (
                      <div
                        key={refKey}
                        className="h-28 rounded-md bg-slate-100 border border-slate-200 animate-pulse"
                      />
                    ))}
                  </div>
                ) : authorizedImages.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {authorizedImages.map((img, idx) => (
                      <button
                        key={img.ref}
                        type="button"
                        onClick={() => setPreviewImage(img)}
                        className="block w-full border border-slate-200 rounded-md overflow-hidden hover:border-[#0D274D] focus:outline-none focus:ring-2 focus:ring-[#0D274D] cursor-pointer"
                      >
                        <img
                          src={img.dataUrl}
                          alt={`Job picture ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-28 object-cover"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Job pictures are currently unavailable.</span>
                  </div>
                )}
              </div>
            )}

            {/* Agreed Quotation Summary (Cash Direct Settlement) */}
            {isConfirmedOrLater && booking.agreedAmountPkr > 0 && (
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Agreed Quotation Amount
                  </p>
                  <p className="font-mono-tabular text-xl font-bold text-[#0D274D] mt-0.5">
                    {formatPkr(booking.agreedAmountPkr)}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Estimated Duration: {booking.agreedDuration}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-slate-700">
                    Direct Cash Settlement
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 max-w-xs">
                    Pay cash directly between customer and provider. No online payment
                    gateway is used.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Contact Privacy Section */}
          {!isAdmin && (
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Phone & WhatsApp Contact Details
              </h3>
              {!isConfirmedOrLater ? (
                <div className="flex items-start gap-2.5 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                  <Lock className="w-4 h-4 text-[#0D274D] shrink-0 mt-0.5" />
                  <span>
                    Contact numbers are protected and hidden until the customer accepts a
                    custom quotation and the booking status becomes Confirmed.
                  </span>
                </div>
              ) : counterpartyPhone ? (
                <div className="flex flex-wrap items-center justify-between gap-4 bg-emerald-50 border border-emerald-200 rounded-md p-4">
                  <div>
                    <p className="text-xs font-medium text-emerald-800">
                      {isCustomerOwner ? 'Provider Contact' : 'Customer Contact'}
                    </p>
                    <p className="font-mono-tabular text-base font-semibold text-slate-900 mt-0.5">
                      {counterpartyPhone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <a
                      href={`tel:${counterpartyPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0D274D] text-white text-xs font-medium rounded-md hover:bg-[#091C38]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                    <a
                      href={`https://wa.me/${formatWhatsAppNumber(counterpartyPhone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 text-white text-xs font-medium rounded-md hover:bg-emerald-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  Booking is confirmed. The counterparty contact record will appear here
                  once synced.
                </p>
              )}
            </div>
          )}

          {/* Provider Action Controls */}
          {isProviderOwner && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Provider Actions
              </h3>

              {(booking.status === 'Pending Provider Response' ||
                booking.status === 'Quotation Rejected') && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuoteForm((p) => !p);
                      setShowDeclineForm(false);
                    }}
                    className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
                  >
                    {booking.status === 'Quotation Rejected'
                      ? 'Send Revised Quotation'
                      : 'Send Custom Quotation'}
                  </button>
                  {booking.status === 'Pending Provider Response' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeclineForm((p) => !p);
                        setShowQuoteForm(false);
                      }}
                      className="px-4 py-2 border border-rose-300 text-rose-700 text-sm font-medium rounded-md hover:bg-rose-50 cursor-pointer"
                    >
                      Decline Request
                    </button>
                  )}
                </div>
              )}

              {booking.status === 'Confirmed' && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStartJob}
                    className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 cursor-pointer"
                  >
                    Mark Job In Progress
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCompleteJob}
                    className="px-4 py-2 bg-emerald-700 text-white text-sm font-medium rounded-md hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
                  >
                    Mark Job Completed
                  </button>
                </div>
              )}

              {booking.status === 'In Progress' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCompleteJob}
                  className="px-4 py-2 bg-emerald-700 text-white text-sm font-medium rounded-md hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
                >
                  Mark Job Completed
                </button>
              )}

              {['Declined', 'Cancelled', 'Completed'].includes(booking.status) && (
                <p className="text-sm text-slate-600">
                  No further provider status actions required ({booking.status}).
                </p>
              )}

              {showDeclineForm && (
                <form
                  onSubmit={handleDeclineBooking}
                  className="pt-4 border-t border-slate-200 space-y-3"
                >
                  <label className="block text-sm font-medium text-slate-700">
                    Reason for Declining
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="e.g., Not available on the requested dates..."
                    className="w-full p-2.5 border border-slate-300 rounded-md text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 bg-rose-700 text-white text-sm font-medium rounded-md hover:bg-rose-800 cursor-pointer"
                    >
                      Confirm Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeclineForm(false)}
                      className="px-4 py-2 border border-slate-300 text-sm rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {showQuoteForm && (
                <form
                  onSubmit={handleSendQuotation}
                  className="pt-4 border-t border-slate-200 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Quoted Amount (PKR) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={quoteAmount}
                        onChange={(e) => setQuoteAmount(e.target.value)}
                        placeholder="e.g., 3500"
                        className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Estimated Job Duration *
                      </label>
                      <input
                        type="text"
                        required
                        value={quoteDuration}
                        onChange={(e) => setQuoteDuration(e.target.value)}
                        placeholder="e.g., 3–4 hours"
                        className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Work Description / Scope *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={quoteScope}
                      onChange={(e) => setQuoteScope(e.target.value)}
                      placeholder="Specify labor, inspection, and whether materials are included..."
                      className="w-full p-2.5 border border-slate-300 rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Additional Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={quoteNotes}
                      onChange={(e) => setQuoteNotes(e.target.value)}
                      placeholder="Any warranty or scheduling notes"
                      className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 cursor-pointer"
                    >
                      {busy ? 'Sending...' : 'Send PKR Quotation'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuoteForm(false)}
                      className="px-4 py-2 border border-slate-300 text-sm rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Quotations List */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Custom Quotations ({quotations.length})
              </h3>
              {isCustomerOwner &&
                ['Pending Provider Response', 'Quotation Sent', 'Quotation Rejected', 'Confirmed'].includes(
                  booking.status
                ) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCancelBooking}
                    className="text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                )}
            </div>

            {quotations.length === 0 ? (
              <p className="text-sm text-slate-500">
                No custom quotation has been submitted for this request yet.
              </p>
            ) : (
              <div className="space-y-4">
                {quotations.map((q) => {
                  const canCustomerRespond =
                    isCustomerOwner &&
                    booking.status === 'Quotation Sent' &&
                    q.status === 'Sent' &&
                    (!activeQuote || activeQuote.id === q.id);
                  return (
                    <div
                      key={q.id}
                      className="border border-slate-200 rounded-md p-4 bg-[#F8FAFC] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono-tabular text-lg font-bold text-[#0D274D]">
                          {formatPkr(q.amountPkr)}
                        </p>
                        <StatusIndicator status={q.status} />
                      </div>
                      <p className="text-xs text-slate-600">
                        Estimated Duration: <strong>{q.estimatedDuration}</strong> · Sent{' '}
                        {formatTimestamp(q.createdAt)}
                      </p>
                      <p className="text-sm text-slate-800 whitespace-pre-line">
                        {q.workScope}
                      </p>
                      {q.additionalNotes && (
                        <p className="text-xs text-slate-600">
                          Notes: {q.additionalNotes}
                        </p>
                      )}

                      {canCustomerRespond && (
                        <div className="pt-2 flex flex-wrap gap-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAcceptQuotation(q)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 text-white text-sm font-medium rounded-md hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Accept Quotation & Confirm Booking</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRejectQuotation(q)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 border border-rose-300 text-rose-700 text-sm font-medium rounded-md hover:bg-rose-50 disabled:opacity-60 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject Quotation</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Review Section (Only after Completed) */}
          {booking.status === 'Completed' && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Customer Rating & Review
              </h3>

              {review ? (
                <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= review.rating
                              ? 'text-[#B07D3C] fill-[#B07D3C]'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                      <span className="ml-1.5 text-sm font-semibold text-slate-800">
                        {review.rating}.0 / 5.0
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatTimestamp(review.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800">{review.comment}</p>
                </div>
              ) : isCustomerOwner && !booking.hasReview ? (
                <form onSubmit={handleSubmitReview} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Rating (1 to 5 Stars)
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRating(s)}
                          className="p-1 cursor-pointer"
                          aria-label={`Rate ${s} stars`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              s <= rating
                                ? 'text-[#B07D3C] fill-[#B07D3C]'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-sm font-medium text-slate-700 ml-2 tabular-nums">
                        {rating} / 5
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Written Feedback *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your honest experience with this provider..."
                      className="w-full p-2.5 border border-slate-300 rounded-md text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Submitting Review...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <p className="text-sm text-slate-500">
                  {booking.hasReview
                    ? 'Customer review submitted.'
                    : 'Waiting for customer review.'}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Real-Time Booking Conversation */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-lg flex flex-col h-[560px]">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#0D274D]" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Booking Messages
                </h3>
              </div>
              <span className="text-xs text-slate-500">{booking.bookingCode}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center px-4">
                  <p className="text-sm text-slate-500">
                    No messages yet. Start a conversation about job requirements,
                    scheduling, or quotation details.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === firebaseUser?.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm ${
                          isMine
                            ? 'bg-[#0D274D] text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        <p className="text-[11px] opacity-75 mb-0.5 font-medium">
                          {msg.senderName} ({msg.senderRole})
                        </p>
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 mt-1">
                        {formatTimestamp(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {(isCustomerOwner || isProviderOwner) && (
              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a message..."
                  maxLength={2000}
                  className="flex-1 h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !chatText.trim()}
                  className="h-10 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Job picture preview"
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-white rounded-lg border border-slate-200 p-3 shadow-xl"
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label="Close image preview"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImage.dataUrl}
              alt="Job attachment full view"
              className="w-full max-h-[80vh] object-contain rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
}
