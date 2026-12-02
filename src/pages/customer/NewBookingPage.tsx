import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Lock, Upload, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { useCategories } from '../../hooks/useCategories';
import { DURATION_OPTIONS, PAKISTAN_CITIES } from '../../lib/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
} from '../../lib/firebase';
import { uploadBookingImages } from '../../lib/imageStorage';
import { clampString, isValidMobile, validateImageFile } from '../../lib/validation';
import type { DurationType, ProviderDoc } from '../../types/dastak';

interface PendingJobFile {
  file: File;
  previewUrl: string;
}

export function NewBookingPage() {
  const { firebaseUser, customerDoc } = useAuth();
  const { search, navigate } = useRouter();
  const { categories } = useCategories();

  const initialProviderId = useMemo(
    () => new URLSearchParams(search).get('providerId') || '',
    [search]
  );

  const [approvedProviders, setApprovedProviders] = useState<ProviderDoc[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);

  const [selectedProviderId, setSelectedProviderId] = useState(initialProviderId);
  const [fullName, setFullName] = useState(customerDoc?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(customerDoc?.mobileNumber || '');
  const [city, setCity] = useState(customerDoc?.city || 'Sahiwal');
  const [areaAddress, setAreaAddress] = useState(customerDoc?.area || '');
  const [categoryName, setCategoryName] = useState('');
  const [workDescription, setWorkDescription] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [durationType, setDurationType] = useState<DurationType>('Hours');
  const [durationDetails, setDurationDetails] = useState('2–4 hours');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [jobFiles, setJobFiles] = useState<PendingJobFile[]>([]);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const syncedCustomerRef = useRef(false);
  const jobFilesRef = useRef<PendingJobFile[]>([]);
  jobFilesRef.current = jobFiles;

  useEffect(() => {
    if (customerDoc && !syncedCustomerRef.current) {
      syncedCustomerRef.current = true;
      setFullName((prev) => prev || customerDoc.fullName || '');
      setMobileNumber((prev) => prev || customerDoc.mobileNumber || '');
      setCity((prev) => prev || customerDoc.city || 'Sahiwal');
      setAreaAddress((prev) => prev || customerDoc.area || '');
    }
  }, [customerDoc]);

  useEffect(() => {
    return () => {
      for (const item of jobFilesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, 'providers'),
      where('verificationStatus', '==', 'APPROVED'),
      where('accountStatus', '==', 'ACTIVE')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ProviderDoc);
        setApprovedProviders(list);
        setLoadingProviders(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'providers');
      }
    );
    return () => unsub();
  }, []);

  const selectedProvider = useMemo(
    () => approvedProviders.find((p) => p.userId === selectedProviderId) || null,
    [approvedProviders, selectedProviderId]
  );

  useEffect(() => {
    if (selectedProvider && !categoryName && selectedProvider.categories.length > 0) {
      setCategoryName(selectedProvider.categories[0]);
      if (!city) setCity(selectedProvider.city);
    }
  }, [selectedProvider, categoryName, city]);

  const handleDurationTypeChange = (nextType: DurationType) => {
    setDurationType(nextType);
    if (nextType === 'Hours') setDurationDetails('2–4 hours');
    else if (nextType === 'One Day') setDurationDetails('1 full day');
    else if (nextType === 'Two Days') setDurationDetails('2 working days');
    else if (nextType === 'Three or More Days') setDurationDetails('3+ working days');
    else setDurationDetails('');
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + jobFiles.length > 5) {
      setError('You can attach up to 5 job pictures.');
      return;
    }
    for (const f of files) {
      const fErr = validateImageFile(f);
      if (fErr) {
        setError(fErr);
        return;
      }
    }
    setError('');
    const wrapped: PendingJobFile[] = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setJobFiles((prev) => [...prev, ...wrapped]);
    e.target.value = '';
  };

  const removeFile = (idx: number) => {
    setJobFiles((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setError('');

    if (!selectedProvider) {
      setError('Please select an approved service provider.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Full name is required.');
      return;
    }
    if (!isValidMobile(mobileNumber)) {
      setError('Please enter a valid Pakistani mobile number.');
      return;
    }
    if (!city.trim()) {
      setError('Please select a city.');
      return;
    }
    if (areaAddress.trim().length < 4) {
      setError('Please enter your complete area / street address.');
      return;
    }
    const matchedCat = categories.find((c) => c.name === categoryName);
    if (!categoryName || !matchedCat) {
      setError('Please select a service category.');
      return;
    }
    const chosenCat = matchedCat;
    if (workDescription.trim().length < 10) {
      setError('Describe the problem or work in at least 10 characters.');
      return;
    }

    let finalDurationDetails = durationDetails.trim();
    if (durationType === 'Custom') {
      if (customStartDate && customEndDate) {
        finalDurationDetails = `${customStartDate} to ${customEndDate}${finalDurationDetails ? ` (${finalDurationDetails})` : ''}`;
      } else if (customStartDate) {
        finalDurationDetails = `${customStartDate}${finalDurationDetails ? ` (${finalDurationDetails})` : ''}`;
      }
    }
    if (!finalDurationDetails) {
      setError('Please specify the required duration or date range.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const valResp = await fetch('/api/validate/booking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          city: city.trim(),
          areaAddress: areaAddress.trim(),
          categoryId: chosenCat.id,
          categoryName: chosenCat.name,
          workDescription: workDescription.trim(),
          additionalInstructions: additionalInstructions.trim(),
          durationType,
          durationDetails: finalDurationDetails,
        }),
      });

      const valData = (await valResp.json().catch(() => ({}))) as {
        valid?: boolean;
        bookingCode?: string;
        errors?: Record<string, string>;
        error?: string;
      };

      if (!valResp.ok || !valData.valid) {
        const msg = valData.errors
          ? Object.values(valData.errors)[0]
          : valData.error || 'Booking validation failed.';
        setError(msg);
        setSubmitting(false);
        return;
      }

      const bookingRef = doc(collection(db, 'bookings'));

      let pictureUrls: string[] = [];
      let imageSkipped = false;
      if (jobFiles.length > 0) {
        try {
          const uploadResult = await uploadBookingImages({
            bookingId: bookingRef.id,
            customerId: firebaseUser.uid,
            providerId: selectedProvider.userId,
            files: jobFiles.map((j) => j.file),
          });
          pictureUrls = uploadResult.refs;
          imageSkipped = uploadResult.skippedCount > 0;
        } catch {
          pictureUrls = [];
          imageSkipped = true;
        }
      }

      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(bookingRef, {
        bookingCode: valData.bookingCode || `DST-${Math.floor(100000 + Math.random() * 900000)}`,
        customerId: firebaseUser.uid,
        providerId: selectedProvider.userId,
        customerName: clampString(fullName, 100),
        providerName: clampString(selectedProvider.fullName, 100),
        categoryId: chosenCat.id,
        categoryName: chosenCat.name,
        city: clampString(city, 80),
        areaAddress: clampString(areaAddress, 300),
        workDescription: clampString(workDescription, 2000),
        additionalInstructions: clampString(additionalInstructions, 1000),
        pictureUrls,
        durationType,
        durationDetails: clampString(finalDurationDetails, 200),
        status: 'Pending Provider Response',
        paymentMethod: 'Cash on Completion',
        paymentStatus: 'Pending Cash Settlement',
        agreedAmountPkr: 0,
        agreedDuration: '',
        activeQuotationId: '',
        hasReview: false,
        createdAt: now,
        updatedAt: now,
      });

      // Store customer phone in isolated contact subdoc (unreadable to provider until Confirmed)
      batch.set(doc(db, 'bookings', bookingRef.id, 'contacts', 'customer'), {
        userId: firebaseUser.uid,
        bookingId: bookingRef.id,
        phone: clampString(mobileNumber, 20),
        updatedAt: now,
      });

      try {
        await batch.commit();
      } catch (fsErr) {
        setError(
          reportFirestoreError(fsErr, OperationType.WRITE, `bookings/${bookingRef.id}`)
        );
        setSubmitting(false);
        return;
      }

      navigate(
        `/customer/bookings/${bookingRef.id}${imageSkipped ? '?imageNotice=1' : ''}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
      <h1 className="font-display text-2xl font-bold text-[#0D274D]">
        Request Service & Custom Quotation
      </h1>
      <p className="text-sm text-slate-600 mt-1 mb-6">
        Describe your job clearly. The selected provider will review your request and
        send a custom PKR quotation before confirmation.
      </p>

      {error && (
        <div className="mb-5 p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!loadingProviders && approvedProviders.length === 0 ? (
        <div className="p-8 border border-dashed border-slate-300 rounded-lg text-center">
          <p className="font-medium text-slate-900">No Approved Providers Available Yet</p>
          <p className="text-sm text-slate-600 mt-1">
            Bookings can only be submitted to administrator-approved service providers.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Provider Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Selected Service Provider *
            </label>
            <select
              required
              value={selectedProviderId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedProviderId(nextId);
                const nextProv = approvedProviders.find((p) => p.userId === nextId);
                if (
                  nextProv &&
                  nextProv.categories.length > 0 &&
                  (!categoryName || !nextProv.categories.includes(categoryName))
                ) {
                  setCategoryName(nextProv.categories[0]);
                }
              }}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
            >
              <option value="">Select an approved provider...</option>
              {approvedProviders.map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.fullName} — {p.city} ({p.categories.join(', ')})
                </option>
              ))}
            </select>
          </div>

          {/* 1 & 2: Full Name & Mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                1. Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                2. Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="0300-1234567"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Lock className="w-3 h-3 shrink-0" />
                Hidden from provider until you accept a quotation.
              </p>
            </div>
          </div>

          {/* 3 & 4: City & Complete Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                3. City *
              </label>
              <select
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                4. Area / Complete Address *
              </label>
              <input
                type="text"
                required
                value={areaAddress}
                onChange={(e) => setAreaAddress(e.target.value)}
                placeholder="House #, Street, Sector / Town"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
          </div>

          {/* 5: Service Category */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              5. Service Category *
            </label>
            <select
              required
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
            >
              <option value="">Select service category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* 6: Problem / Work Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              6. Problem / Work Description *
            </label>
            <textarea
              required
              rows={4}
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              placeholder="Explain the issue, rooms/appliances involved, and what work is needed..."
              className="w-full p-3 border border-slate-300 rounded-md text-sm"
            />
          </div>

          {/* Flexible Required Duration */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-4 space-y-3">
            <label className="block text-sm font-medium text-slate-800">
              Required Duration *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleDurationTypeChange(opt.value)}
                  className={`px-3 py-2 text-xs font-medium rounded border transition-colors cursor-pointer ${
                    durationType === opt.value
                      ? 'bg-[#0D274D] border-[#0D274D] text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {durationType === 'Custom' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">End Date</label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Custom Schedule Note
                  </label>
                  <input
                    type="text"
                    value={durationDetails}
                    onChange={(e) => setDurationDetails(e.target.value)}
                    placeholder="e.g., Weekends only"
                    className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Duration / Preferred Time Details *
                </label>
                <input
                  type="text"
                  required
                  value={durationDetails}
                  onChange={(e) => setDurationDetails(e.target.value)}
                  placeholder="Specify hours, preferred date, or morning/evening slot"
                  className="w-full h-9 px-3 bg-white border border-slate-300 rounded text-sm"
                />
              </div>
            )}
          </div>

          {/* 7: Job Pictures (Optional) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              7. Job Pictures (Optional · Up to 5 images, compressed automatically)
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-md text-sm text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Upload Job Pictures</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>

            {jobFiles.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {jobFiles.map((item, idx) => (
                  <div
                    key={`${item.file.name}-${idx}`}
                    className="relative w-20 h-20 border border-slate-200 rounded-md overflow-hidden"
                  >
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label="Remove picture"
                      className="absolute top-1 right-1 w-5 h-5 bg-slate-900/80 text-white rounded-full flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 8: Additional Instructions */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              8. Additional Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="Gate instructions, parking notes, or materials preference..."
              className="w-full p-3 border border-slate-300 rounded-md text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-5 bg-[#0D274D] text-white text-sm font-semibold rounded-md hover:bg-[#091C38] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting Booking Request...' : 'Submit Booking Request'}
          </button>
        </form>
      )}
    </div>
  );
}
