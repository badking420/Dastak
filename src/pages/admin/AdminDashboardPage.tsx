import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { FolderPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { INITIAL_CATEGORIES } from '../../lib/constants';
import {
  db,
  handleFirestoreError,
  OperationType,
  reportFirestoreError,
} from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminLogs';
import type { BookingDoc, CustomerDoc, ProviderDoc } from '../../types/dastak';

export function AdminDashboardPage() {
  const { firebaseUser, isOwner } = useAuth();
  const { navigate } = useRouter();

  const [customers, setCustomers] = useState<CustomerDoc[]>([]);
  const [providers, setProviders] = useState<ProviderDoc[]>([]);
  const [bookings, setBookings] = useState<BookingDoc[]>([]);
  const [categoryCount, setCategoryCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState('');
  const [seedError, setSeedError] = useState('');

  useEffect(() => {
    const unsubCust = onSnapshot(
      collection(db, 'customers'),
      (snap) => {
        setCustomers(snap.docs.map((d) => d.data() as CustomerDoc));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customers')
    );

    const unsubProv = onSnapshot(
      collection(db, 'providers'),
      (snap) => {
        setProviders(snap.docs.map((d) => d.data() as ProviderDoc));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'providers')
    );

    const unsubBook = onSnapshot(
      collection(db, 'bookings'),
      (snap) => {
        setBookings(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BookingDoc, 'id'>),
          }))
        );
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );

    getDocs(collection(db, 'categories'))
      .then((snap) => setCategoryCount(snap.size))
      .catch(() => setCategoryCount(0));

    return () => {
      unsubCust();
      unsubProv();
      unsubBook();
    };
  }, []);

  const handleSeedCategories = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    setSeedMsg('');
    setSeedError('');
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();
      for (const cat of INITIAL_CATEGORIES) {
        batch.set(
          doc(db, 'categories', cat.id),
          {
            name: cat.name,
            description: cat.description,
            iconName: cat.iconName,
            isActive: true,
            displayOrder: cat.displayOrder,
            createdAt: now,
            updatedAt: now,
          },
          { merge: true }
        );
      }
      await batch.commit();
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'CATEGORY_CREATED',
        targetType: 'categories',
        targetId: 'initial_7',
        summary: 'Initialized the 7 default DASTAK service categories in Firestore.',
      });
      setCategoryCount(INITIAL_CATEGORIES.length);
      setSeedMsg('7 initial service categories persisted to Firestore.');
    } catch (err) {
      setSeedError(reportFirestoreError(err, OperationType.WRITE, 'categories'));
    } finally {
      setSeeding(false);
    }
  };

  const pendingProviders = providers.filter(
    (p) => p.verificationStatus === 'PENDING_VERIFICATION'
  ).length;
  const approvedProviders = providers.filter(
    (p) => p.verificationStatus === 'APPROVED'
  ).length;

  const pendingBookings = bookings.filter((b) =>
    ['Pending Provider Response', 'Quotation Sent', 'Quotation Rejected'].includes(
      b.status
    )
  ).length;
  const completedBookings = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledBookings = bookings.filter((b) =>
    ['Cancelled', 'Declined'].includes(b.status)
  ).length;

  const stats = [
    { label: 'Total Customers', value: customers.length },
    { label: 'Total Providers', value: providers.length },
    { label: 'Pending Provider Applications', value: pendingProviders },
    { label: 'Approved Providers', value: approvedProviders },
    { label: 'Total Bookings', value: bookings.length },
    { label: 'Pending Bookings', value: pendingBookings },
    { label: 'Completed Bookings', value: completedBookings },
    { label: 'Cancelled / Declined Bookings', value: cancelledBookings },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Admin Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Live metrics calculated directly from Firestore records.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {categoryCount === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedCategories}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B07D3C] text-white text-sm font-medium rounded-md hover:bg-[#96672C] cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{seeding ? 'Saving...' : 'Initialize 7 Categories in Firestore'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/admin/verification')}
            className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
          >
            Review Pending Providers ({pendingProviders})
          </button>
        </div>
      </div>

      {seedError && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {seedError}
        </div>
      )}
      {seedMsg && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {seedMsg}
        </div>
      )}

      {/* 8 Genuine Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white border border-slate-200 rounded-lg p-5"
          >
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
              {loading ? '—' : s.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
