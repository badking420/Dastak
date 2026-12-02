import { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CategoryIcon } from '../../components/CategoryIcon';
import { useAuth } from '../../contexts/AuthContext';
import { useCategories } from '../../hooks/useCategories';
import { INITIAL_CATEGORIES } from '../../lib/constants';
import { db, OperationType, reportFirestoreError } from '../../lib/firebase';
import { logAdminAction } from '../../lib/adminLogs';
import { clampString } from '../../lib/validation';
import type { CategoryDoc } from '../../types/dastak';

const ICON_OPTIONS = [
  'Droplets',
  'Zap',
  'Home',
  'Paintbrush',
  'Hammer',
  'Wind',
  'Cpu',
  'Wrench',
  'Briefcase',
];

export function AdminCategoriesPage() {
  const { firebaseUser, isOwner } = useAuth();
  const { categories, fromFirestore, loading } = useCategories(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Wrench');
  const [displayOrder, setDisplayOrder] = useState('8');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSeedDefaults = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    setFeedback('');
    setError('');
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
        summary: 'Initialized 7 default DASTAK categories.',
      });
      setFeedback('Initialized the 7 default categories in Firestore.');
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.WRITE, 'categories'));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (name.trim().length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }

    setBusy(true);
    setFeedback('');
    setError('');
    try {
      const slug =
        editingId ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') ||
        `cat-${Date.now()}`;

      if (editingId) {
        await updateDoc(doc(db, 'categories', editingId), {
          name: clampString(name, 80),
          description: clampString(description, 300),
          iconName,
          displayOrder: Number(displayOrder) || 1,
          updatedAt: serverTimestamp(),
        });
        await logAdminAction({
          actorId: firebaseUser.uid,
          actorEmail: firebaseUser.email || '',
          actorRole: isOwner ? 'owner' : 'admin',
          actionType: 'CATEGORY_UPDATED',
          targetType: 'category',
          targetId: editingId,
          summary: `Updated category "${name.trim()}".`,
        });
        setFeedback(`Updated category "${name.trim()}".`);
      } else {
        await setDoc(doc(db, 'categories', slug), {
          name: clampString(name, 80),
          description: clampString(description, 300),
          iconName,
          isActive: true,
          displayOrder: Number(displayOrder) || categories.length + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await logAdminAction({
          actorId: firebaseUser.uid,
          actorEmail: firebaseUser.email || '',
          actorRole: isOwner ? 'owner' : 'admin',
          actionType: 'CATEGORY_CREATED',
          targetType: 'category',
          targetId: slug,
          summary: `Created category "${name.trim()}".`,
        });
        setFeedback(`Created category "${name.trim()}".`);
      }

      setName('');
      setDescription('');
      setIconName('Wrench');
      setDisplayOrder(String(categories.length + 2));
      setEditingId(null);
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.WRITE, 'categories'));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (cat: CategoryDoc) => {
    if (!firebaseUser) return;
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      await updateDoc(doc(db, 'categories', cat.id), {
        isActive: !cat.isActive,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'CATEGORY_UPDATED',
        targetType: 'category',
        targetId: cat.id,
        summary: `${!cat.isActive ? 'Activated' : 'Deactivated'} category "${cat.name}".`,
      });
      setFeedback(
        `Category "${cat.name}" ${!cat.isActive ? 'activated' : 'deactivated'}.`
      );
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.UPDATE, `categories/${cat.id}`));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: CategoryDoc) => {
    if (!firebaseUser) return;
    setBusy(true);
    setFeedback('');
    setError('');
    try {
      await deleteDoc(doc(db, 'categories', cat.id));
      await logAdminAction({
        actorId: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: isOwner ? 'owner' : 'admin',
        actionType: 'CATEGORY_DELETED',
        targetType: 'category',
        targetId: cat.id,
        summary: `Removed category "${cat.name}".`,
      });
      if (editingId === cat.id) {
        setEditingId(null);
        setName('');
        setDescription('');
      }
      setFeedback(`Removed category "${cat.name}".`);
    } catch (err) {
      setError(reportFirestoreError(err, OperationType.DELETE, `categories/${cat.id}`));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D274D]">
            Service Category Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Add, edit, activate, deactivate, or remove Firestore service categories.
          </p>
        </div>

        {!fromFirestore && (
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedDefaults}
            className="px-4 py-2 bg-[#B07D3C] text-white text-sm font-medium rounded-md hover:bg-[#96672C] cursor-pointer"
          >
            Initialize 7 Default Categories
          </button>
        )}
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

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-semibold text-slate-900">
          {editingId ? 'Edit Category' : 'Add New Category'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Solar Panel Maintenance"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Icon</label>
            <select
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
            >
              {ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Display Order
            </label>
            <input
              type="number"
              min={1}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of services covered..."
            className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{editingId ? 'Save Category' : 'Add Category'}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setDescription('');
              }}
              className="px-4 py-2 border border-slate-300 text-sm rounded-md cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Categories Table */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading categories...</div>
        ) : categories.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No categories stored in Firestore yet. Click &ldquo;Initialize 7 Default
            Categories&rdquo; or add a new category above.
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded bg-[#0D274D]/5 text-[#0D274D] flex items-center justify-center shrink-0">
                  <CategoryIcon iconName={cat.iconName} className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {cat.name}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      (Order: {cat.displayOrder} · {cat.isActive ? 'Active' : 'Inactive'})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{cat.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setName(cat.name);
                    setDescription(cat.description);
                    setIconName(cat.iconName);
                    setDisplayOrder(String(cat.displayOrder ?? 1));
                  }}
                  className="p-2 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                  aria-label={`Edit ${cat.name}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleActive(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                    cat.isActive
                      ? 'border-amber-300 text-amber-800 hover:bg-amber-50'
                      : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  {cat.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(cat)}
                  className="p-2 border border-rose-200 rounded text-rose-700 hover:bg-rose-50 cursor-pointer"
                  aria-label={`Remove ${cat.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
