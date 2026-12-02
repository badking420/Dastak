import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { INITIAL_CATEGORIES } from '../lib/constants';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CategoryDoc } from '../types/dastak';

export function useCategories(includeInactive = false) {
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromFirestore, setFromFirestore] = useState(false);

  useEffect(() => {
    const colRef = collection(db, 'categories');
    const q = includeInactive
      ? query(colRef)
      : query(colRef, where('isActive', '==', true));

    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty && !includeInactive) {
          // Display official initial categories directory until admin persists custom category edits in Firestore
          setCategories(INITIAL_CATEGORIES);
          setFromFirestore(false);
        } else {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CategoryDoc, 'id'>),
          }));
          list.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
          setCategories(list);
          setFromFirestore(true);
        }
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'categories');
      }
    );

    return () => unsub();
  }, [includeInactive]);

  return { categories, loading, fromFirestore };
}
