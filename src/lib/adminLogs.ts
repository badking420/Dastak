import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, OperationType, reportFirestoreError } from './firebase';

export async function logAdminAction(params: {
  actorId: string;
  actorEmail: string;
  actorRole: 'owner' | 'admin';
  actionType: string;
  targetType: string;
  targetId: string;
  summary: string;
}) {
  try {
    await addDoc(collection(db, 'activityLogs'), {
      actorId: params.actorId,
      actorEmail: params.actorEmail.slice(0, 150),
      actorRole: params.actorRole,
      actionType: params.actionType.slice(0, 60),
      targetType: params.targetType.slice(0, 60),
      targetId: params.targetId.slice(0, 128),
      summary: params.summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    reportFirestoreError(err, OperationType.CREATE, 'activityLogs');
  }
}
