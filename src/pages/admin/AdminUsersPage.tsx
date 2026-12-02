import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { formatTimestamp, PAKISTAN_CITIES } from '../../lib/constants';
import {
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
} from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminLogs';
import { clampString } from '../../lib/validation';
import type { AccountStatus, CustomerDoc, ProviderDoc } from '../../types/dastak';

export function AdminUsersPage({ mode }: { mode: 'customers' | 'providers' }) {
  const { firebaseUser, isOwner } = useAuth();
  const [customers, setCustomers] = useState<CustomerDoc[]>([]);
  const [providers, setProviders] = useState<ProviderDoc[]>([]);
  const [editingProvider, setEditingProvider] = useState<ProviderDoc | null>(null);
  const [editCity, setEditCity] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editCharges, setEditCharges] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'customers') {
      const unsub = onSnapshot(
        collection(db, 'customers'),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as CustomerDoc);
          list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
          setCustomers(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customers')
      );
      return () => unsub();
    }

    const unsub = onSnapshot(
      collection(db, 'providers'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ProviderDoc);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setProviders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'providers')
    );
    return () => unsub();
  }, [mode]);

  const toggleCustomerStatus = async (cust: CustomerDoc, nextStatus: AccountStatus) => {
    if (!firebaseUser) return;
    setBusyId(cust.userId);
    setFeedback('');
    setError('');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();
      batch.update(doc(db, 'customers', cust.userId), {
        status: nextStatus,
        updatedAt: now,
      });
      batch.update(doc(db, 'users', cust.userId), {
        status: nextStatus,
        updatedAt: now,
      });
      await batch.commit();
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'CUSTOMER_STATUS_CHANGED',
        targetType: 'customer',
        targetId: cust.userId,
        summary: `Set customer ${cust.fullName} account status to ${nextStatus}.`,
      });
      setFeedback(`Customer ${cust.fullName} updated to ${nextStatus}.`);
    } catch (err) {
      setError(
        reportFirestoreError(err, OperationType.UPDATE, `customers/${cust.userId}`)
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleProviderStatus = async (prov: ProviderDoc, nextStatus: AccountStatus) => {
    if (!firebaseUser) return;
    setBusyId(prov.userId);
    setFeedback('');
    setError('');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();
      batch.update(doc(db, 'providers', prov.userId), {
        accountStatus: nextStatus,
        updatedAt: now,
      });
      batch.update(doc(db, 'users', prov.userId), {
        status: nextStatus,
        updatedAt: now,
      });
      await batch.commit();
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType:
          nextStatus === 'ACTIVE' ? 'PROVIDER_ACTIVATED' : 'PROVIDER_SUSPENDED',
        targetType: 'provider',
        targetId: prov.userId,
        summary: `Set provider ${prov.fullName} account status to ${nextStatus}.`,
      });
      setFeedback(`Provider ${prov.fullName} updated to ${nextStatus}.`);
    } catch (err) {
      setError(
        reportFirestoreError(err, OperationType.UPDATE, `providers/${prov.userId}`)
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProviderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !editingProvider) return;
    if (editArea.trim().length < 2 || editCharges.trim().length < 2) {
      setError('Service area and service charges must each be at least 2 characters.');
      return;
    }
    setBusyId(editingProvider.userId);
    setFeedback('');
    setError('');
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'providers', editingProvider.userId), {
        city: clampString(editCity, 80),
        serviceArea: clampString(editArea, 250),
        serviceCharges: clampString(editCharges, 200),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'PROVIDER_UPDATED',
        targetType: 'provider',
        targetId: editingProvider.userId,
        summary: `Updated permitted profile info for provider ${editingProvider.fullName}.`,
      });
      setEditingProvider(null);
      setFeedback(`Updated provider ${editingProvider.fullName}.`);
    } catch (err) {
      setError(
        reportFirestoreError(
          err,
          OperationType.UPDATE,
          `providers/${editingProvider.userId}`
        )
      );
    } finally {
      setBusyId(null);
    }
  };

  if (mode === 'customers') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Customer Management ({customers.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View registered customer accounts and manage active/deactivated states.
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

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          {customers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No registered customers yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers.map((c) => (
                  <tr key={c.userId} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{c.fullName}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs">
                      {c.mobileNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {formatTimestamp(c.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {c.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          disabled={busyId === c.userId}
                          onClick={() => toggleCustomerStatus(c, 'DEACTIVATED')}
                          className="px-3 py-1.5 border border-rose-300 text-rose-700 text-xs font-medium rounded hover:bg-rose-50 cursor-pointer"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === c.userId}
                          onClick={() => toggleCustomerStatus(c, 'ACTIVE')}
                          className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-medium rounded hover:bg-emerald-800 cursor-pointer"
                        >
                          Activate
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

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h1 className="font-display text-2xl font-bold text-[#0D274D]">
          Provider Management ({providers.length})
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          View all providers, edit permitted profile fields, or suspend/activate accounts.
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

      {editingProvider && (
        <form
          onSubmit={handleSaveProviderEdit}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Edit Permitted Info: {editingProvider.fullName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                City
              </label>
              <select
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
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
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Service Area
              </label>
              <input
                type="text"
                required
                value={editArea}
                onChange={(e) => setEditArea(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Service Charges
              </label>
              <input
                type="text"
                required
                value={editCharges}
                onChange={(e) => setEditCharges(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busyId === editingProvider.userId}
              className="px-4 py-2 bg-[#0D274D] text-white text-xs font-medium rounded-md cursor-pointer"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditingProvider(null)}
              className="px-4 py-2 border border-slate-300 text-xs rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        {providers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No registered service providers yet.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Account</th>
                <th className="py-3 px-4">Jobs</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {providers.map((p) => (
                <tr key={p.userId} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">{p.fullName}</p>
                    <p className="text-xs text-slate-500">{p.categories.join(', ')}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    {p.city} — {p.serviceArea}
                  </td>
                  <td className="py-3 px-4">
                    <StatusIndicator status={p.verificationStatus} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusIndicator status={p.accountStatus} />
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs">
                    {p.completedJobsCount}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProvider(p);
                        setEditCity(p.city);
                        setEditArea(p.serviceArea);
                        setEditCharges(p.serviceCharges);
                      }}
                      className="px-2.5 py-1 border border-slate-300 text-xs rounded hover:bg-white cursor-pointer"
                    >
                      Edit
                    </button>
                    {p.accountStatus === 'ACTIVE' ? (
                      <button
                        type="button"
                        disabled={busyId === p.userId}
                        onClick={() => toggleProviderStatus(p, 'SUSPENDED')}
                        className="px-2.5 py-1 border border-rose-300 text-rose-700 text-xs rounded hover:bg-rose-50 cursor-pointer"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === p.userId}
                        onClick={() => toggleProviderStatus(p, 'ACTIVE')}
                        className="px-2.5 py-1 bg-emerald-700 text-white text-xs rounded hover:bg-emerald-800 cursor-pointer"
                      >
                        Activate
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
