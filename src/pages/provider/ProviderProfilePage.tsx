import { useEffect, useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Upload } from 'lucide-react';
import { ProviderAvatar } from '../../components/ProviderAvatar';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { useCategories } from '../../hooks/useCategories';
import { PAKISTAN_CITIES, WORKING_DAYS } from '../../lib/constants';
import { db, OperationType, reportFirestoreError } from '../../lib/firebase';
import { uploadProviderAvatar } from '../../lib/imageStorage';
import { clampString, isValidMobile, validateImageFile } from '../../lib/validation';

export function ProviderProfilePage({ editMode = false }: { editMode?: boolean }) {
  const { firebaseUser, providerDoc, providerPrivateDoc, refreshUserData } = useAuth();
  const { navigate } = useRouter();
  const { categories } = useCategories();

  const [fullName, setFullName] = useState(providerDoc?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(
    providerPrivateDoc?.mobileNumber || ''
  );
  const [city, setCity] = useState(providerDoc?.city || 'Sahiwal');
  const [serviceArea, setServiceArea] = useState(providerDoc?.serviceArea || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    providerDoc?.categories || []
  );
  const [skillsAndExperience, setSkillsAndExperience] = useState(
    providerDoc?.skillsAndExperience || ''
  );
  const [shortDescription, setShortDescription] = useState(
    providerDoc?.shortDescription || ''
  );
  const [yearsOfExperience, setYearsOfExperience] = useState(
    String(providerDoc?.yearsOfExperience ?? 0)
  );
  const [serviceCharges, setServiceCharges] = useState(
    providerDoc?.serviceCharges || ''
  );
  const [availableDays, setAvailableDays] = useState<string[]>(
    providerDoc?.availableDays || []
  );
  const [availableHours, setAvailableHours] = useState(
    providerDoc?.availableHours || ''
  );
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!providerDoc) return;
    setFullName(providerDoc.fullName || '');
    setCity(providerDoc.city || 'Sahiwal');
    setServiceArea(providerDoc.serviceArea || '');
    setSelectedCategories(providerDoc.categories || []);
    setSkillsAndExperience(providerDoc.skillsAndExperience || '');
    setShortDescription(providerDoc.shortDescription || '');
    setYearsOfExperience(String(providerDoc.yearsOfExperience ?? 0));
    setServiceCharges(providerDoc.serviceCharges || '');
    setAvailableDays(providerDoc.availableDays || []);
    setAvailableHours(providerDoc.availableHours || '');
  }, [providerDoc, editMode]);

  useEffect(() => {
    if (providerPrivateDoc) {
      setMobileNumber(providerPrivateDoc.mobileNumber || '');
    }
  }, [providerPrivateDoc, editMode]);

  useEffect(() => {
    if (!newPhotoFile) {
      setPhotoPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(newPhotoFile);
    setPhotoPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [newPhotoFile]);

  if (!providerDoc) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-600">
        Loading provider profile...
      </div>
    );
  }

  if (!editMode) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <ProviderAvatar
              profilePictureUrl={providerDoc.profilePictureUrl}
              fullName={providerDoc.fullName}
              className="w-20 h-20 rounded-lg object-cover border border-slate-200 shrink-0"
              iconClassName="w-8 h-8"
            />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#0D274D]">
                {providerDoc.fullName}
              </h1>
              <p className="text-sm text-[#B07D3C] font-medium">
                {providerDoc.categories.join(' · ')}
              </p>
              <div className="mt-2">
                <StatusIndicator status={providerDoc.verificationStatus} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/provider/edit-profile')}
            className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
          >
            Edit Profile
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Email Address (Private)</p>
            <p className="text-slate-900 mt-0.5">{providerPrivateDoc?.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Mobile Number (Private until Confirmed)</p>
            <p className="text-slate-900 mt-0.5 font-mono-tabular">
              {providerPrivateDoc?.mobileNumber}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">CNIC (Admin Verification Only)</p>
            <p className="text-slate-900 mt-0.5 font-mono-tabular">
              {providerPrivateDoc?.cnicNumber}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">City & Service Area</p>
            <p className="text-slate-900 mt-0.5">
              {providerDoc.city} — {providerDoc.serviceArea}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Experience & Completed Jobs</p>
            <p className="text-slate-900 mt-0.5 tabular-nums">
              {providerDoc.yearsOfExperience} years · {providerDoc.completedJobsCount}{' '}
              completed jobs
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Service Charges</p>
            <p className="text-slate-900 mt-0.5">{providerDoc.serviceCharges}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Working Days</p>
            <p className="text-slate-900 mt-0.5">
              {providerDoc.availableDays.join(', ')}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Working Hours</p>
            <p className="text-slate-900 mt-0.5">{providerDoc.availableHours}</p>
          </div>
        </div>

        <div>
          <p className="text-xs text-slate-500">Short Introduction</p>
          <p className="text-sm text-slate-800 mt-1 whitespace-pre-line">
            {providerDoc.shortDescription}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Skills & Experience</p>
          <p className="text-sm text-slate-800 mt-1 whitespace-pre-line">
            {providerDoc.skillsAndExperience}
          </p>
        </div>
      </div>
    );
  }

  const toggleCategory = (name: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(name)) return prev.filter((c) => c !== name);
      if (prev.length >= 10) {
        setError('You may select up to 10 service categories.');
        return prev;
      }
      setError('');
      return [...prev, name];
    });
  };

  const toggleDay = (day: string) => {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setError('');
    setSuccess('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!isValidMobile(mobileNumber)) {
      setError('Enter a valid Pakistani mobile number.');
      return;
    }
    if (!city.trim() || serviceArea.trim().length < 2) {
      setError('City and complete service area (at least 2 characters) are required.');
      return;
    }
    if (selectedCategories.length === 0 || selectedCategories.length > 10) {
      setError('Select between 1 and 10 service categories.');
      return;
    }
    if (skillsAndExperience.trim().length < 5) {
      setError('Skills and experience must be at least 5 characters.');
      return;
    }
    if (shortDescription.trim().length < 10) {
      setError('Short description must be at least 10 characters.');
      return;
    }
    if (serviceCharges.trim().length < 2) {
      setError('Service charges must be at least 2 characters.');
      return;
    }
    if (availableDays.length === 0) {
      setError('Select at least one working day.');
      return;
    }
    if (availableHours.trim().length < 2) {
      setError('Available working hours are required.');
      return;
    }

    setSaving(true);
    try {
      let profilePictureUrl = providerDoc.profilePictureUrl;
      let photoWarning = '';
      if (newPhotoFile) {
        const uploadRes = await uploadProviderAvatar(firebaseUser.uid, newPhotoFile);
        if (uploadRes.url) {
          profilePictureUrl = uploadRes.url;
        }
        if (uploadRes.skippedReason) {
          photoWarning = uploadRes.skippedReason;
        }
      }

      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'users', firebaseUser.uid), {
        fullName: clampString(fullName, 100),
        updatedAt: now,
      });

      batch.update(doc(db, 'providers', firebaseUser.uid), {
        fullName: clampString(fullName, 100),
        profilePictureUrl: clampString(profilePictureUrl, 300),
        city: clampString(city, 80),
        serviceArea: clampString(serviceArea, 250),
        categories: selectedCategories.slice(0, 10),
        skillsAndExperience: clampString(skillsAndExperience, 1500),
        shortDescription: clampString(shortDescription, 1000),
        yearsOfExperience: Math.max(0, Math.min(70, Number(yearsOfExperience) || 0)),
        serviceCharges: clampString(serviceCharges, 200),
        availableDays: availableDays.slice(0, 7),
        availableHours: clampString(availableHours, 120),
        updatedAt: now,
      });

      batch.update(doc(db, 'providers_private', firebaseUser.uid), {
        mobileNumber: clampString(mobileNumber, 20),
        updatedAt: now,
      });

      await batch.commit();
      setNewPhotoFile(null);
      await refreshUserData();
      setSuccess(
        photoWarning
          ? `Provider profile updated. (${photoWarning})`
          : 'Provider profile updated successfully.'
      );
    } catch (err) {
      setError(
        reportFirestoreError(err, OperationType.UPDATE, `providers/${firebaseUser.uid}`)
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Edit Provider Profile
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            CNIC, verification status, and completed jobs count cannot be edited here.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/provider/profile')}
          className="text-sm text-slate-600 hover:underline cursor-pointer"
        >
          View Profile
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {success}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex flex-wrap items-center gap-4 p-4 bg-[#F8FAFC] border border-slate-200 rounded-md">
          {photoPreviewUrl ? (
            <img
              src={photoPreviewUrl}
              alt="Preview"
              className="w-16 h-16 rounded-md object-cover border border-slate-300"
            />
          ) : (
            <ProviderAvatar
              profilePictureUrl={providerDoc.profilePictureUrl}
              fullName={providerDoc.fullName}
              className="w-16 h-16 rounded-md object-cover border border-slate-300 shrink-0"
              iconClassName="w-7 h-7"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{newPhotoFile ? newPhotoFile.name : 'Change Profile Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  if (!f) return;
                  const msg = validateImageFile(f);
                  if (msg) setError(msg);
                  else {
                    setError('');
                    setNewPhotoFile(f);
                  }
                }}
                className="hidden"
              />
            </label>
            {newPhotoFile && (
              <button
                type="button"
                onClick={() => setNewPhotoFile(null)}
                className="px-2.5 py-1.5 text-xs text-slate-600 border border-slate-300 bg-white rounded hover:bg-slate-50 cursor-pointer"
              >
                Cancel Photo
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full Name *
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
              Mobile Number *
            </label>
            <input
              type="tel"
              required
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
            <select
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
              Service Area *
            </label>
            <input
              type="text"
              required
              value={serviceArea}
              onChange={(e) => setServiceArea(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Service Categories *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {categories.map((cat) => {
              const checked = selectedCategories.includes(cat.name);
              return (
                <label
                  key={cat.id}
                  className={`flex items-center gap-2 p-2.5 border rounded-md text-sm cursor-pointer ${
                    checked
                      ? 'bg-[#0D274D]/5 border-[#0D274D] text-[#0D274D] font-medium'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat.name)}
                  />
                  <span>{cat.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Skills & Experience *
          </label>
          <textarea
            rows={3}
            required
            value={skillsAndExperience}
            onChange={(e) => setSkillsAndExperience(e.target.value)}
            className="w-full p-3 border border-slate-300 rounded-md text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Short Description *
          </label>
          <textarea
            rows={3}
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full p-3 border border-slate-300 rounded-md text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Years of Experience *
            </label>
            <input
              type="number"
              min={0}
              max={70}
              required
              value={yearsOfExperience}
              onChange={(e) => setYearsOfExperience(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Service Charges *
            </label>
            <input
              type="text"
              required
              value={serviceCharges}
              onChange={(e) => setServiceCharges(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Available Working Days *
          </label>
          <div className="flex flex-wrap gap-2">
            {WORKING_DAYS.map((day) => {
              const checked = availableDays.includes(day);
              return (
                <label
                  key={day}
                  className={`px-3 py-1.5 border rounded-md text-xs font-medium cursor-pointer ${
                    checked
                      ? 'bg-[#0D274D] border-[#0D274D] text-white'
                      : 'border-slate-300 text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDay(day)}
                    className="sr-only"
                  />
                  <span>{day}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Available Working Hours *
          </label>
          <input
            type="text"
            required
            value={availableHours}
            onChange={(e) => setAvailableHours(e.target.value)}
            className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving Profile...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
