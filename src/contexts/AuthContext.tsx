import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  OperationType,
  reportFirestoreError,
} from '../lib/firebase';
import { ADMIN_EMAILS, PROJECT_OWNER_EMAIL } from '../lib/constants';
import { uploadProviderAvatar } from '../lib/imageStorage';
import { clampString, mapAuthError } from '../lib/validation';
import type {
  AdminDoc,
  CustomerDoc,
  ProviderDoc,
  ProviderPrivateDoc,
  UserDoc,
  UserRole,
} from '../types/dastak';

export interface CustomerRegistrationPayload {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
}

export interface ProviderRegistrationPayload {
  fullName: string;
  profilePictureFile: File | null;
  mobileNumber: string;
  email: string;
  password: string;
  cnicNumber: string;
  city: string;
  serviceArea: string;
  categories: string[];
  skillsAndExperience: string;
  shortDescription: string;
  yearsOfExperience: number;
  serviceCharges: string;
  availableDays: string[];
  availableHours: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  userDoc: UserDoc | null;
  customerDoc: CustomerDoc | null;
  providerDoc: ProviderDoc | null;
  providerPrivateDoc: ProviderPrivateDoc | null;
  adminDoc: AdminDoc | null;
  activeRole: UserRole | null;
  isAdmin: boolean;
  isOwner: boolean;
  refreshUserData: () => Promise<void>;
  registerCustomer: (payload: CustomerRegistrationPayload) => Promise<void>;
  registerProvider: (payload: ProviderRegistrationPayload) => Promise<{ warning?: string }>;
  loginWithEmail: (email: string, password: string, expectedRole?: UserRole) => Promise<UserRole>;
  loginAdminWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  sendAdminResetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userDoc, setUserDoc] = useState<UserDoc | null>(null);
  const [customerDoc, setCustomerDoc] = useState<CustomerDoc | null>(null);
  const [providerDoc, setProviderDoc] = useState<ProviderDoc | null>(null);
  const [providerPrivateDoc, setProviderPrivateDoc] = useState<ProviderPrivateDoc | null>(null);
  const [adminDoc, setAdminDoc] = useState<AdminDoc | null>(null);
  const registrationInFlightRef = useRef(false);

  const clearProfileState = useCallback(() => {
    setUserDoc(null);
    setCustomerDoc(null);
    setProviderDoc(null);
    setProviderPrivateDoc(null);
    setAdminDoc(null);
  }, []);

  const loadUserRecords = useCallback(
    async (user: User) => {
      const normalizedEmail = user.email?.trim().toLowerCase() || '';
      const isVerifiedOwner =
        normalizedEmail === PROJECT_OWNER_EMAIL.toLowerCase() && user.emailVerified;
      const isVerifiedAllowlistedAdmin =
        ADMIN_EMAILS.includes(normalizedEmail as (typeof ADMIN_EMAILS)[number]) &&
        user.emailVerified;

      let loadedAdmin: AdminDoc | null = null;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (adminSnap.exists()) {
          loadedAdmin = adminSnap.data() as AdminDoc;
        } else if (isVerifiedOwner) {
          const ownerPayload = {
            uid: user.uid,
            email: user.email!,
            fullName: user.displayName || 'Project Owner',
            role: 'owner' as const,
            status: 'ACTIVE' as const,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'admins', user.uid), ownerPayload);
          const freshAdminSnap = await getDoc(doc(db, 'admins', user.uid));
          if (freshAdminSnap.exists()) {
            loadedAdmin = freshAdminSnap.data() as AdminDoc;
          }
        }
      } catch (err) {
        if (isVerifiedOwner) {
          reportFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
        }
      }
      setAdminDoc(loadedAdmin);

      let loadedUser: UserDoc | null = null;
      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (userSnap.exists()) {
          loadedUser = userSnap.data() as UserDoc;
        }
      } catch (err) {
        reportFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      const hasActiveAdmin =
        isVerifiedOwner ||
        (isVerifiedAllowlistedAdmin && Boolean(loadedAdmin && loadedAdmin.status === 'ACTIVE'));

      // Enforce suspended / deactivated accounts across active sessions
      if (
        loadedUser &&
        (loadedUser.status === 'SUSPENDED' || loadedUser.status === 'DEACTIVATED') &&
        !hasActiveAdmin
      ) {
        await signOut(auth);
        clearProfileState();
        return;
      }

      setUserDoc(loadedUser);

      if (loadedUser?.role === 'customer') {
        try {
          const custSnap = await getDoc(doc(db, 'customers', user.uid));
          setCustomerDoc(custSnap.exists() ? (custSnap.data() as CustomerDoc) : null);
        } catch (err) {
          reportFirestoreError(err, OperationType.GET, `customers/${user.uid}`);
        }
        setProviderDoc(null);
        setProviderPrivateDoc(null);
      } else if (loadedUser?.role === 'provider') {
        try {
          const [provSnap, privSnap] = await Promise.all([
            getDoc(doc(db, 'providers', user.uid)),
            getDoc(doc(db, 'providers_private', user.uid)),
          ]);
          setProviderDoc(provSnap.exists() ? (provSnap.data() as ProviderDoc) : null);
          setProviderPrivateDoc(
            privSnap.exists() ? (privSnap.data() as ProviderPrivateDoc) : null
          );
        } catch (err) {
          reportFirestoreError(err, OperationType.GET, `providers/${user.uid}`);
        }
        setCustomerDoc(null);
      } else {
        setCustomerDoc(null);
        setProviderDoc(null);
        setProviderPrivateDoc(null);
      }

      // Verify session against Node.js backend cleanly
      try {
        const token = await user.getIdToken();
        await fetch('/api/auth/verify-session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
      } catch {
        // Non-blocking if API check temporarily unreachable
      }
    },
    [clearProfileState]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        if (!registrationInFlightRef.current) {
          try {
            await loadUserRecords(user);
          } catch (err) {
            console.error('Failed to load user profile:', err);
          }
        }
      } else {
        clearProfileState();
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [clearProfileState, loadUserRecords]);

  const refreshUserData = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await loadUserRecords(auth.currentUser);
    }
  }, [loadUserRecords]);

  const registerCustomer = useCallback(
    async (payload: CustomerRegistrationPayload) => {
      const valResp = await fetch('/api/validate/customer-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: payload.fullName,
          mobileNumber: payload.mobileNumber,
          email: payload.email,
        }),
      });

      if (!valResp.ok) {
        const valJson = (await valResp.json().catch(() => ({}))) as {
          errors?: Record<string, string>;
        };
        const firstErr = valJson.errors
          ? Object.values(valJson.errors)[0]
          : 'Invalid customer registration details.';
        throw new Error(firstErr);
      }

      const valJson = (await valResp.json()) as {
        sanitized: { fullName: string; mobileNumber: string; email: string };
      };
      const sanitized = valJson.sanitized;

      let createdUser: User | null = null;
      registrationInFlightRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          sanitized.email,
          payload.password
        );
        createdUser = cred.user;

        const batch = writeBatch(db);
        const now = serverTimestamp();

        batch.set(doc(db, 'users', createdUser.uid), {
          uid: createdUser.uid,
          role: 'customer',
          fullName: clampString(sanitized.fullName, 100),
          email: clampString(sanitized.email, 150),
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        });

        batch.set(doc(db, 'customers', createdUser.uid), {
          userId: createdUser.uid,
          fullName: clampString(sanitized.fullName, 100),
          mobileNumber: clampString(sanitized.mobileNumber, 20),
          email: clampString(sanitized.email, 150),
          city: '',
          area: '',
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        });

        try {
          await batch.commit();
        } catch (fsErr) {
          await createdUser.delete().catch((delErr) => {
            console.error('[DASTAK Auth Rollback] Failed to delete orphaned auth user:', delErr);
          });
          await signOut(auth).catch(() => {});
          clearProfileState();
          const msg = reportFirestoreError(
            fsErr,
            OperationType.WRITE,
            `users/${createdUser.uid}`
          );
          throw new Error(msg);
        }

        await sendEmailVerification(createdUser).catch((verErr) => {
          console.warn('[DASTAK Auth] Verification email could not be queued:', verErr);
        });
        await loadUserRecords(createdUser);
      } catch (err) {
        const errCode = (err as { code?: string })?.code;
        if (err instanceof Error && !errCode && !err.message.startsWith('Firebase:')) {
          console.error('[DASTAK Customer Registration Error]', err);
          throw err;
        }
        throw new Error(mapAuthError(err, 'registerCustomer'));
      } finally {
        registrationInFlightRef.current = false;
      }
    },
    [clearProfileState, loadUserRecords]
  );

  const registerProvider = useCallback(
    async (payload: ProviderRegistrationPayload): Promise<{ warning?: string }> => {
      const valResp = await fetch('/api/validate/provider-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: payload.fullName,
          mobileNumber: payload.mobileNumber,
          email: payload.email,
          cnicNumber: payload.cnicNumber,
          city: payload.city,
          serviceArea: payload.serviceArea,
          categories: payload.categories.slice(0, 10),
          skillsAndExperience: payload.skillsAndExperience,
          shortDescription: payload.shortDescription,
          yearsOfExperience: payload.yearsOfExperience,
          serviceCharges: payload.serviceCharges,
          availableDays: payload.availableDays,
          availableHours: payload.availableHours,
        }),
      });

      if (!valResp.ok) {
        const valJson = (await valResp.json().catch(() => ({}))) as {
          errors?: Record<string, string>;
        };
        const firstErr = valJson.errors
          ? Object.values(valJson.errors)[0]
          : 'Invalid provider registration details.';
        throw new Error(firstErr);
      }

      let createdUser: User | null = null;
      let uploadWarning: string | undefined;
      registrationInFlightRef.current = true;

      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          payload.email.trim().toLowerCase(),
          payload.password
        );
        createdUser = cred.user;

        // Profile picture upload is optional and must never block provider registration
        let profilePictureUrl = '';
        if (payload.profilePictureFile) {
          try {
            const avatarResult = await uploadProviderAvatar(
              createdUser.uid,
              payload.profilePictureFile
            );
            profilePictureUrl = avatarResult.url;
            if (avatarResult.skippedReason) {
              uploadWarning = avatarResult.skippedReason;
            }
          } catch (uploadErr) {
            uploadWarning =
              uploadErr instanceof Error
                ? `${uploadErr.message} Your registration proceeded without a photo.`
                : 'Optional profile picture could not be uploaded; your registration still succeeded.';
          }
        }

        const batch = writeBatch(db);
        const now = serverTimestamp();

        batch.set(doc(db, 'users', createdUser.uid), {
          uid: createdUser.uid,
          role: 'provider',
          fullName: clampString(payload.fullName, 100),
          email: clampString(payload.email.trim().toLowerCase(), 150),
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        });

        batch.set(doc(db, 'providers', createdUser.uid), {
          userId: createdUser.uid,
          fullName: clampString(payload.fullName, 100),
          profilePictureUrl: clampString(profilePictureUrl, 300),
          city: clampString(payload.city, 80),
          serviceArea: clampString(payload.serviceArea, 250),
          categories: payload.categories.slice(0, 10),
          skillsAndExperience: clampString(payload.skillsAndExperience, 1500),
          shortDescription: clampString(payload.shortDescription, 1000),
          yearsOfExperience: Number(payload.yearsOfExperience) || 0,
          serviceCharges: clampString(payload.serviceCharges, 200),
          availableDays: payload.availableDays.slice(0, 7),
          availableHours: clampString(payload.availableHours, 120),
          verificationStatus: 'PENDING_VERIFICATION',
          accountStatus: 'ACTIVE',
          completedJobsCount: 0,
          averageRating: 0,
          reviewsCount: 0,
          createdAt: now,
          updatedAt: now,
        });

        batch.set(doc(db, 'providers_private', createdUser.uid), {
          userId: createdUser.uid,
          email: clampString(payload.email.trim().toLowerCase(), 150),
          mobileNumber: clampString(payload.mobileNumber, 20),
          cnicNumber: clampString(payload.cnicNumber, 15),
          createdAt: now,
          updatedAt: now,
        });

        try {
          await batch.commit();
        } catch (fsErr) {
          await createdUser.delete().catch((delErr) => {
            console.error('[DASTAK Auth Rollback] Failed to delete orphaned provider auth user:', delErr);
          });
          await signOut(auth).catch(() => {});
          clearProfileState();
          const msg = reportFirestoreError(
            fsErr,
            OperationType.WRITE,
            `providers/${createdUser.uid}`
          );
          throw new Error(msg);
        }

        await sendEmailVerification(createdUser).catch((verErr) => {
          console.warn('[DASTAK Auth] Provider verification email could not be queued:', verErr);
        });
        await loadUserRecords(createdUser);
        return { warning: uploadWarning };
      } catch (err) {
        const errCode = (err as { code?: string })?.code;
        if (err instanceof Error && !errCode && !err.message.startsWith('Firebase:')) {
          console.error('[DASTAK Provider Registration Error]', err);
          throw err;
        }
        throw new Error(mapAuthError(err, 'registerProvider'));
      } finally {
        registrationInFlightRef.current = false;
      }
    },
    [clearProfileState, loadUserRecords]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string, expectedRole?: UserRole): Promise<UserRole> => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const user = cred.user;

        const normalizedEmail = user.email?.trim().toLowerCase() || '';
        const isVerifiedOwner =
          normalizedEmail === PROJECT_OWNER_EMAIL.toLowerCase() && user.emailVerified;
        const isVerifiedAllowlistedAdmin =
          ADMIN_EMAILS.includes(normalizedEmail as (typeof ADMIN_EMAILS)[number]) &&
          user.emailVerified;

        if (expectedRole === 'admin' && !isVerifiedAllowlistedAdmin) {
          await signOut(auth);
          throw new Error('Access denied: only the two approved administrator email accounts can access this portal.');
        }

        const adminSnap = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
        const hasActiveAdmin =
          isVerifiedOwner ||
          (isVerifiedAllowlistedAdmin &&
            Boolean(adminSnap?.exists() && adminSnap.data()?.status === 'ACTIVE'));

        const userSnap = await getDoc(doc(db, 'users', user.uid)).catch(() => null);
        const uData = userSnap?.exists() ? (userSnap.data() as UserDoc) : null;

        let resolvedRole: UserRole | null = null;
        if (hasActiveAdmin && (expectedRole === 'admin' || !uData)) {
          resolvedRole = 'admin';
        } else if (uData) {
          resolvedRole = uData.role;
        }

        if (!resolvedRole) {
          await signOut(auth);
          throw new Error('No authorized DASTAK profile found for this account.');
        }

        if (
          expectedRole &&
          resolvedRole !== expectedRole &&
          !(expectedRole === 'admin' && hasActiveAdmin)
        ) {
          await signOut(auth);
          throw new Error(
            `This account is registered as a ${resolvedRole}. Please use the ${resolvedRole} login portal.`
          );
        }

        if (
          uData &&
          (uData.status === 'SUSPENDED' || uData.status === 'DEACTIVATED') &&
          !hasActiveAdmin
        ) {
          await signOut(auth);
          throw new Error(
            `Your account is currently ${uData.status.toLowerCase()}. Contact DASTAK administration for assistance.`
          );
        }

        await loadUserRecords(user);
        return resolvedRole;
      } catch (err) {
        const errCode = (err as { code?: string })?.code;
        if (err instanceof Error && !errCode && !err.message.startsWith('Firebase:')) {
          throw err;
        }
        throw new Error(mapAuthError(err, 'loginWithEmail'));
      }
    },
    [loadUserRecords]
  );

  const loginAdminWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const user = cred.user;

      const normalizedEmail = user.email?.trim().toLowerCase() || '';
      const isVerifiedOwner =
        normalizedEmail === PROJECT_OWNER_EMAIL.toLowerCase() && user.emailVerified;
      const isVerifiedAllowlistedAdmin =
        ADMIN_EMAILS.includes(normalizedEmail as (typeof ADMIN_EMAILS)[number]) &&
        user.emailVerified;

      const adminSnap = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
      const isAuthorizedAdmin =
        isVerifiedOwner ||
        (isVerifiedAllowlistedAdmin &&
          Boolean(adminSnap?.exists() && adminSnap.data()?.status === 'ACTIVE'));

      if (!isAuthorizedAdmin) {
        await signOut(auth);
        throw new Error(
          'Access denied: this Google account is not authorized as a DASTAK Administrator.'
        );
      }

      await loadUserRecords(user);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Access denied')) {
        throw err;
      }
      throw new Error(mapAuthError(err, 'loginAdminWithGoogle'));
    }
  }, [loadUserRecords]);

  const logout = useCallback(async () => {
    await signOut(auth);
    clearProfileState();
  }, [clearProfileState]);

  const sendResetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapAuthError(err, 'sendResetPassword'));
    }
  }, []);

  const sendAdminResetPassword = useCallback(async (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!ADMIN_EMAILS.includes(normalizedEmail as (typeof ADMIN_EMAILS)[number])) {
      throw new Error('Password reset is available only for the two approved administrator email accounts.');
    }
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
    } catch (err) {
      throw new Error(mapAuthError(err, 'sendResetPassword'));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('You must be signed in to resend the verification email.');
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const isOwner = Boolean(
    firebaseUser?.email &&
      firebaseUser.email.toLowerCase() === PROJECT_OWNER_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified
  );

  const normalizedCurrentEmail = firebaseUser?.email?.trim().toLowerCase() || '';
  const isAdmin = Boolean(
    isOwner ||
      (firebaseUser?.emailVerified &&
        ADMIN_EMAILS.includes(normalizedCurrentEmail as (typeof ADMIN_EMAILS)[number]) &&
        adminDoc?.status === 'ACTIVE')
  );

  const activeRole: UserRole | null = isAdmin
    ? 'admin'
    : userDoc?.role ?? null;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        userDoc,
        customerDoc,
        providerDoc,
        providerPrivateDoc,
        adminDoc,
        activeRole,
        isAdmin,
        isOwner,
        refreshUserData,
        registerCustomer,
        registerProvider,
        loginWithEmail,
        loginAdminWithGoogle,
        logout,
        sendResetPassword,
        sendAdminResetPassword,
        resendVerificationEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
