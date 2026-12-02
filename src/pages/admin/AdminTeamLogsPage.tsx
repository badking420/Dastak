import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ShieldAlert, Trash2, UserPlus } from 'lucide-react';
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
import { clampString, isValidEmail } from '../../lib/validation';
import type { ActivityLogDoc, AdminDoc } from '../../types/dastak';

export function AdminTeamLogsPage({ mode }: { mode: 'admins' | 'logs' }) {
  const { firebaseUser, isOwner } = useAuth();
  const [admins, setAdmins] = useState<AdminDoc[]>([]);
  const [logs, setLogs] = useState<ActivityLogDoc[]>([]);

  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'admins') {
      const unsub = onSnapshot(
        collection(db, 'admins'),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as AdminDoc);
          list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
          setAdmins(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
      );
      return () => unsub();
    }

    const unsub = onSnapshot(
      collection(db, 'activityLogs'),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ActivityLogDoc, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setLogs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'activityLogs')
    );
    return () => unsub();
  }, [mode]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isOwner) return;
    setError('');
    setFeedback('');

    const uid = newUid.trim();
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
      setError('Enter a valid Firebase Auth UID (letters, numbers, _ or -).');
      return;
    }
    if (!isValidEmail(newEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (newName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setBusy(true);
    try {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: clampString(newEmail.trim().toLowerCase(), 150),
        fullName: clampString(newName, 100),
        role: 'admin',
        status: 'ACTIVE',
        createdBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: 'owner',
        actionType: 'ADMIN_ADDED',
        targetType: 'admin',
        targetId: uid,
        summary: `Authorized new admin ${newName.trim()} (${newEmail.trim()}).`,
      });
      setNewUid('');
      setNewEmail('');
      setNewName('');
      setFeedback('Administrator account authorized.');
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.CREATE, `admins/${uid}`));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAdminStatus = async (admin: AdminDoc) => {
    if (!firebaseUser || !isOwner || admin.uid === firebaseUser.uid) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const nextStatus = admin.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      await updateDoc(doc(db, 'admins', admin.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: 'owner',
        actionType: 'ADMIN_UPDATED',
        targetType: 'admin',
        targetId: admin.uid,
        summary: `Changed admin ${admin.email} status to ${nextStatus}.`,
      });
      setFeedback(`Updated admin ${admin.email} to ${nextStatus}.`);
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.UPDATE, `admins/${admin.uid}`));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAdmin = async (admin: AdminDoc) => {
    if (!firebaseUser || !isOwner || admin.uid === firebaseUser.uid) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await deleteDoc(doc(db, 'admins', admin.uid));
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: 'owner',
        actionType: 'ADMIN_REMOVED',
        targetType: 'admin',
        targetId: admin.uid,
        summary: `Revoked administrator authorization for ${admin.email}.`,
      });
      setFeedback(`Revoked admin access for ${admin.email}.`);
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.DELETE, `admins/${admin.uid}`));
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'logs') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Administrative Activity Logs ({logs.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Immutable audit trail generated from real administrative actions.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          {logs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No administrative actions recorded yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                      {formatTimestamp(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#0D274D]">
                      {log.actionType}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {log.actorEmail} ({log.actorRole})
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-800">{log.summary}</td>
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
          Administrator Management
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Public administrator registration is disabled. Only the Project Owner may
          authorize or revoke administrator accounts.
        </p>
      </div>

      {!isOwner && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5 text-sm text-slate-700">
          <ShieldAlert className="w-4 h-4 text-[#0D274D] shrink-0 mt-0.5" />
          <span>
            You are signed in as an authorized administrator. Adding or revoking admin
            privileges is restricted strictly to the Project Owner.
          </span>
        </div>
      )}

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

      {isOwner && (
        <form
          onSubmit={handleAddAdmin}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Authorize New Administrator
          </h2>
          <p className="text-xs text-slate-600">
            Create the user in Firebase Console &rarr; Authentication, then enter their
            Firebase Auth UID, email, and name below.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Firebase Auth UID *
              </label>
              <input
                type="text"
                required
                value={newUid}
                onChange={(e) => setNewUid(e.target.value)}
                placeholder="Firebase User UID"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="admin@barani.edu.pk"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Administrator Name"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Authorize Administrator</span>
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {admins.map((a) => (
          <div
            key={a.uid}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {a.fullName}{' '}
                <span className="text-xs font-normal text-[#B07D3C]">({a.role})</span>
              </p>
              <p className="text-xs text-slate-600">{a.email}</p>
              <p className="font-mono-tabular text-[11px] text-slate-400 mt-0.5">
                UID: {a.uid} · Added {formatTimestamp(a.createdAt)}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <StatusIndicator status={a.status} />
              {isOwner && a.uid !== firebaseUser?.uid && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleAdminStatus(a)}
                    className="px-3 py-1.5 border border-slate-300 text-xs rounded hover:bg-slate-50 cursor-pointer"
                  >
                    {a.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRemoveAdmin(a)}
                    className="p-2 border border-rose-200 text-rose-700 rounded hover:bg-rose-50 cursor-pointer"
                    aria-label="Remove admin"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
