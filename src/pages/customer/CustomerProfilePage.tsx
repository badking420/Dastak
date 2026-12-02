import { useEffect, useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { PAKISTAN_CITIES } from '../../lib/constants';
import { db, OperationType, reportFirestoreError } from '../../lib/firebase';
import { clampString, isValidMobile } from '../../lib/validation';

export function CustomerProfilePage() {
  const { firebaseUser, customerDoc, refreshUserData } = useAuth();

  const [fullName, setFullName] = useState(customerDoc?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(customerDoc?.mobileNumber || '');
  const [city, setCity] = useState(customerDoc?.city || '');
  const [area, setArea] = useState(customerDoc?.area || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!customerDoc) return;
    setFullName(customerDoc.fullName || '');
    setMobileNumber(customerDoc.mobileNumber || '');
    setCity(customerDoc.city || '');
    setArea(customerDoc.area || '');
  }, [customerDoc]);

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

    setSaving(true);
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'users', firebaseUser.uid), {
        fullName: clampString(fullName, 100),
        updatedAt: now,
      });

      batch.update(doc(db, 'customers', firebaseUser.uid), {
        fullName: clampString(fullName, 100),
        mobileNumber: clampString(mobileNumber, 20),
        city: clampString(city, 80),
        area: clampString(area, 200),
        updatedAt: now,
      });

      await batch.commit();
      await refreshUserData();
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(
        reportFirestoreError(err, OperationType.UPDATE, `customers/${firebaseUser.uid}`)
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-[#0D274D]">
        Customer Profile
      </h1>
      <p className="text-sm text-slate-600 mt-1 mb-6">
        Manage your contact details used when booking service providers.
      </p>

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

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Email Address
          </label>
          <input
            type="email"
            disabled
            value={customerDoc?.email || firebaseUser?.email || ''}
            className="w-full h-10 px-3 bg-slate-100 border border-slate-200 rounded-md text-sm text-slate-600"
          />
        </div>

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
            >
              <option value="">Select City</option>
              {PAKISTAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Default Area / Address
            </label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g., Model Town, Sahiwal"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving Changes...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
