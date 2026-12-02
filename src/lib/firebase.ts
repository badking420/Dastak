import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import {
  collection,
  getDocsFromServer,
  getFirestore,
  limit,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const configWithOptionalRtdb = firebaseConfig as typeof firebaseConfig & {
  databaseURL?: string;
};

function normalizeRealtimeDatabaseUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isHttpsRtdbHost =
      parsed.protocol === 'https:' &&
      (host.endsWith('.firebaseio.com') || host.endsWith('.firebasedatabase.app'));
    const isLocalEmulator =
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (host === 'localhost' || host === '127.0.0.1');

    if (!isHttpsRtdbHost && !isLocalEmulator) {
      return null;
    }

    const subdomain = host.split('.')[0];
    if (!subdomain || subdomain === 'undefined' || subdomain === 'null') {
      return null;
    }

    return parsed.origin;
  } catch {
    return null;
  }
}

const rawEnvDatabaseUrl =
  typeof import.meta.env?.VITE_FIREBASE_DATABASE_URL === 'string'
    ? import.meta.env.VITE_FIREBASE_DATABASE_URL.trim()
    : '';
const rawConfigDatabaseUrl = configWithOptionalRtdb.databaseURL?.trim() || '';

const validEnvDatabaseUrl = normalizeRealtimeDatabaseUrl(rawEnvDatabaseUrl);
const validConfigDatabaseUrl = normalizeRealtimeDatabaseUrl(rawConfigDatabaseUrl);

if (rawEnvDatabaseUrl && !validEnvDatabaseUrl) {
  console.warn(
    '[DASTAK Config] Ignoring invalid VITE_FIREBASE_DATABASE_URL. Expected https://<your-project>.firebaseio.com or https://<your-db>.firebasedatabase.app. Optional image storage will remain disabled.'
  );
}

export const databaseUrlConfigured: string | null =
  validEnvDatabaseUrl || validConfigDatabaseUrl || null;

export const firebaseProjectId = firebaseConfig.projectId;
export const firebaseAuthDomain = firebaseConfig.authDomain;

const app = initializeApp(
  databaseUrlConfigured
    ? { ...firebaseConfig, databaseURL: databaseUrlConfigured }
    : firebaseConfig
);

// CRITICAL: Pass firebaseConfig.firestoreDatabaseId so Firestore connects to the provisioned database
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

let rtdbInstance: Database | null = null;
if (databaseUrlConfigured) {
  try {
    rtdbInstance = getDatabase(app, databaseUrlConfigured);
  } catch (err) {
    console.warn('[DASTAK Config] Realtime Database initialization skipped:', err);
    rtdbInstance = null;
  }
}

export const rtdb: Database | null = rtdbInstance;
export const hasRealtimeDatabase = Boolean(rtdbInstance);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function buildErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildErrorInfo(error, operationType, path);
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function reportFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): string {
  const errInfo = buildErrorInfo(error, operationType, path);
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return getReadableError(new Error(JSON.stringify(errInfo)));
}

export function getReadableError(error: unknown): string {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          return 'Permission denied: you are not authorized to perform this action.';
        }
        if (parsed.error.includes('Quota exceeded')) {
          return 'Service request limit reached temporarily. Please try again later.';
        }
        return parsed.error;
      }
    } catch {
      // Not JSON-formatted FirestoreErrorInfo
    }
    return error.message;
  }
  return String(error);
}

async function testConnection() {
  try {
    await getDocsFromServer(
      query(collection(db, 'categories'), where('isActive', '==', true), limit(1))
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

void testConnection();
