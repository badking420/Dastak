import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
} from 'lucide-react';
import { ProviderAvatar } from '../../components/ProviderAvatar';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { formatTimestamp } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { ProviderDoc, ReviewDoc } from '../../types/dastak';

export function ProviderPublicProfilePage({ providerId }: { providerId: string }) {
  const { navigate } = useRouter();
  const { activeRole } = useAuth();
  const [provider, setProvider] = useState<ProviderDoc | null>(null);
  const [reviews, setReviews] = useState<ReviewDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [notAvailable, setNotAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProvider() {
      setLoading(true);
      setNotAvailable(false);
      try {
        const snap = await getDoc(doc(db, 'providers', providerId));
        if (!active) return;
        if (!snap.exists()) {
          setNotAvailable(true);
          setProvider(null);
        } else {
          const data = snap.data() as ProviderDoc;
          if (data.verificationStatus !== 'APPROVED' || data.accountStatus !== 'ACTIVE') {
            setNotAvailable(true);
            setProvider(null);
          } else {
            setProvider(data);
          }
        }
      } catch {
        // Firestore rule denies public get on non-approved providers
        if (active) {
          setNotAvailable(true);
          setProvider(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProvider();
    return () => {
      active = false;
    };
  }, [providerId]);

  useEffect(() => {
    if (!provider) return;
    const q = query(
      collection(db, 'reviews'),
      where('providerId', '==', providerId),
      where('isHidden', '==', false)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ReviewDoc, 'id'>),
        }));
        list.sort((a, b) => {
          const tA = a.createdAt?.toMillis?.() ?? 0;
          const tB = b.createdAt?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setReviews(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'reviews');
      }
    );
    return () => unsub();
  }, [provider, providerId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (notAvailable || !provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-lg p-10">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Provider Profile Unavailable
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Only approved and active service providers have public profiles on DASTAK.
          </p>
          <button
            type="button"
            onClick={() => navigate('/providers')}
            className="mt-5 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
          >
            Back to Service Providers
          </button>
        </div>
      </div>
    );
  }

  const handleBookClick = () => {
    if (activeRole === 'provider' || activeRole === 'admin') {
      navigate(`/login/customer`);
      return;
    }
    navigate(`/customer/book?providerId=${provider.userId}`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <button
        type="button"
        onClick={() => navigate('/providers')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0D274D] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Providers</span>
      </button>

      {/* Main 9-field Public Profile Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            {/* 1. Profile Picture */}
            <ProviderAvatar
              profilePictureUrl={provider.profilePictureUrl}
              fullName={provider.fullName}
              className="w-24 h-24 rounded-lg object-cover border border-slate-200 shrink-0"
              iconClassName="w-10 h-10"
            />

            <div>
              {/* 2. Full Name */}
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0D274D]">
                  {provider.fullName}
                </h1>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified Provider
                </span>
              </div>

              {/* 3. Service Categories */}
              <p className="text-sm font-medium text-[#B07D3C] mt-1.5">
                {provider.categories.join(' · ')}
              </p>

              {/* 6. City and Service Area */}
              <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-2">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  {provider.city} — {provider.serviceArea}
                </span>
              </p>

              {/* 5, 8, 9: Years of Experience, Ratings, Completed Jobs Count */}
              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-slate-700 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  {provider.yearsOfExperience} Years Experience
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[#B07D3C] fill-[#B07D3C]" />
                  {provider.reviewsCount > 0
                    ? `${provider.averageRating.toFixed(1)} / 5.0 (${provider.reviewsCount} review${provider.reviewsCount === 1 ? '' : 's'})`
                    : 'No reviews yet'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{provider.completedJobsCount} Completed Jobs</span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleBookClick}
              className="w-full sm:w-auto px-6 py-3 bg-[#0D274D] text-white text-sm font-semibold rounded-md hover:bg-[#091C38] transition-colors cursor-pointer whitespace-nowrap"
            >
              Request Custom Quotation
            </button>
            <p className="text-xs text-slate-500 mt-2 text-center sm:text-right">
              Phone & WhatsApp revealed after confirmation
            </p>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div className="md:col-span-2 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Introduction
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                {provider.shortDescription}
              </p>
            </div>

            {/* 4. Skills and Experience */}
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Skills and Experience
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                {provider.skillsAndExperience}
              </p>
            </div>
          </div>

          {/* 7. Available Working Days and Hours + Service Charges */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-5 space-y-4 h-fit">
            <div>
              <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Available Working Days
              </h3>
              <p className="text-sm text-slate-800 mt-1">
                {provider.availableDays.join(', ')}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Working Hours
              </h3>
              <p className="text-sm text-slate-800 mt-1">{provider.availableHours}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Standard Charges Note
              </h3>
              <p className="text-sm text-slate-800 mt-1">{provider.serviceCharges}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 8. Customer Reviews and Ratings */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Customer Reviews & Ratings
            </h2>
            <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
              {reviews.length === 0
                ? 'No completed job reviews submitted yet.'
                : `${reviews.length} verified review${reviews.length === 1 ? '' : 's'} from completed bookings`}
            </p>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 rounded-md">
            <p className="text-sm text-slate-500">
              Reviews will appear here once customers complete bookings and submit ratings.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {rev.customerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {rev.categoryName} · {formatTimestamp(rev.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 tabular-nums">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= rev.rating
                            ? 'text-[#B07D3C] fill-[#B07D3C]'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-sm font-semibold text-slate-800">
                      {rev.rating}.0
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">
                  {rev.comment}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
