import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { CheckCircle2, Shield, XCircle } from 'lucide-react';
import { ProviderAvatar } from '../../components/ProviderAvatar';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { formatTimestamp } from '../../lib/constants';
import {
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
} from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminLogs';
import { clampString } from '../../lib/validation';
import type { ProviderDoc, ProviderPrivateDoc } from '../../types/dastak';

export function AdminVerificationPage() {
  const { firebaseUser, isOwner } = useAuth();
  const [providers, setProviders] = useState<ProviderDoc[]>([]);
  const [privateMap, setPrivateMap] = useState<Record<string, ProviderPrivateDoc>>({});
  const [filter, setFilter] = useState<'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING_VERIFICATION');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubP = onSnapshot(
      collection(db, 'providers'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ProviderDoc);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setProviders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'providers')
    );

    const unsubPriv = onSnapshot(
      collection(db, 'providers_private'),
      (snap) => {
        const map: Record<string, ProviderPrivateDoc> = {};
        for (const d of snap.docs) {
          map[d.id] = d.data() as ProviderPrivateDoc;
        }
        setPrivateMap(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'providers_private')
    );

    return () => {
      unsubP();
      unsubPriv();
    };
  }, []);

  const handleApprove = async (prov: ProviderDoc) => {
    if (!firebaseUser) return;
    setBusyId(prov.userId);
    setFeedback('');
    setError('');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'providers', prov.userId), {
        verificationStatus: 'APPROVED',
        accountStatus: 'ACTIVE',
        updatedAt: now,
      });

      batch.update(doc(db, 'providers_private', prov.userId), {
        rejectionReason: '',
        reviewedBy: firebaseUser.uid,
        reviewedAt: now,
        updatedAt: now,
      });

      batch.update(doc(db, 'users', prov.userId), {
        status: 'ACTIVE',
        updatedAt: now,
      });

      await batch.commit();
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'PROVIDER_APPROVED',
        targetType: 'provider',
        targetId: prov.userId,
        summary: `Approved provider ${prov.fullName} (${prov.city}).`,
      });
      setFeedback(`Provider ${prov.fullName} approved and now publicly visible.`);
    } catch (err) {
      setError(
        reportFirestoreError(err, OperationType.UPDATE, `providers/${prov.userId}`)
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (prov: ProviderDoc) => {
    if (!firebaseUser) return;
    const reason = rejectionReason.trim();
    if (reason.length < 3) {
      setError('Please enter a clear rejection reason.');
      return;
    }

    setBusyId(prov.userId);
    setFeedback('');
    setError('');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'providers', prov.userId), {
        verificationStatus: 'REJECTED',
        updatedAt: now,
      });

      batch.update(doc(db, 'providers_private', prov.userId), {
        rejectionReason: clampString(reason, 500),
        reviewedBy: firebaseUser.uid,
        reviewedAt: now,
        updatedAt: now,
      });

      await batch.commit();
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'PROVIDER_REJECTED',
        targetType: 'provider',
        targetId: prov.userId,
        summary: `Rejected provider ${prov.fullName}: ${reason}`,
      });
      setRejectingId(null);
      setRejectionReason('');
      setFeedback(`Provider ${prov.fullName} rejected with reason.`);
    } catch (err) {
      setError(
        reportFirestoreError(err, OperationType.UPDATE, `providers/${prov.userId}`)
      );
    } finally {
      setBusyId(null);
    }
  };

  const filtered =
    filter === 'ALL'
      ? providers
      : providers.filter((p) => p.verificationStatus === filter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Provider Verification & CNIC Review
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect provider details and private CNIC numbers before approving public
            visibility.
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
        >
          <option value="PENDING_VERIFICATION">Pending Verification</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="ALL">All Applications</option>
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

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
          No provider applications in this category.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((prov) => {
            const priv = privateMap[prov.userId];
            return (
              <div
                key={prov.userId}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <ProviderAvatar
                      profilePictureUrl={prov.profilePictureUrl}
                      fullName={prov.fullName}
                      className="w-16 h-16 rounded-md object-cover border border-slate-200 shrink-0"
                      iconClassName="w-7 h-7"
                    />
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {prov.fullName}
                      </h2>
                      <p className="text-xs text-[#B07D3C] font-medium">
                        {prov.categories.join(' · ')}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {prov.city} — {prov.serviceArea} · {prov.yearsOfExperience} yrs
                        exp · Applied {formatTimestamp(prov.createdAt)}
                      </p>
                    </div>
                  </div>
                  <StatusIndicator status={prov.verificationStatus} />
                </div>

                {/* Private CNIC & Contact Vault (Admin Only) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F8FAFC] border border-slate-200 rounded-md text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-[#0D274D]" /> CNIC (Admin Only)
                    </p>
                    <p className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                      {priv?.cnicNumber || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Mobile Number</p>
                    <p className="font-mono-tabular text-slate-900 mt-0.5">
                      {priv?.mobileNumber || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Email Address</p>
                    <p className="text-slate-900 mt-0.5 truncate">
                      {priv?.email || '—'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Skills & Experience
                    </p>
                    <p className="text-slate-700 mt-1">{prov.skillsAndExperience}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Introduction & Charges
                    </p>
                    <p className="text-slate-700 mt-1">{prov.shortDescription}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Charges: {prov.serviceCharges} · {prov.availableDays.join(', ')} (
                      {prov.availableHours})
                    </p>
                  </div>
                </div>

                {priv?.rejectionReason && prov.verificationStatus === 'REJECTED' && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded text-sm text-rose-800">
                    <strong>Rejection Reason:</strong> {priv.rejectionReason}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-3">
                  {prov.verificationStatus !== 'APPROVED' && (
                    <button
                      type="button"
                      disabled={busyId === prov.userId}
                      onClick={() => handleApprove(prov)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 text-white text-sm font-medium rounded-md hover:bg-emerald-800 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve Provider</span>
                    </button>
                  )}

                  {prov.verificationStatus !== 'REJECTED' && (
                    <button
                      type="button"
                      disabled={busyId === prov.userId}
                      onClick={() => {
                        setRejectingId(
                          rejectingId === prov.userId ? null : prov.userId
                        );
                        setRejectionReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-rose-300 text-rose-700 text-sm font-medium rounded-md hover:bg-rose-50 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject Application</span>
                    </button>
                  )}
                </div>

                {rejectingId === prov.userId && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                    <label className="block text-sm font-medium text-slate-700">
                      Rejection Reason (Visible to Provider) *
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain why the application is rejected (e.g., invalid CNIC, incomplete location details)..."
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-md text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === prov.userId}
                        onClick={() => handleReject(prov)}
                        className="px-4 py-2 bg-rose-700 text-white text-xs font-medium rounded-md cursor-pointer"
                      >
                        Confirm Rejection
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="px-4 py-2 border border-slate-300 bg-white text-xs rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
