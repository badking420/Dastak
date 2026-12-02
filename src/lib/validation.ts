export const CNIC_REGEX = /^[0-9]{5}-[0-9]{7}-[0-9]$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MOBILE_REGEX = /^(\+92|0)?3[0-9]{9}$/;

export function normalizeMobile(input: string): string {
  return input.trim();
}

export function isValidMobile(input: string): boolean {
  const cleaned = input.replace(/[\s-]/g, '');
  return MOBILE_REGEX.test(cleaned);
}

export function isValidCnic(input: string): boolean {
  return CNIC_REGEX.test(input.trim());
}

export function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function isValidEmail(input: string): boolean {
  return EMAIL_REGEX.test(input.trim()) && input.trim().length <= 150;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return null;
}

export function validateImageFile(file: File): string | null {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return `"${file.name}" must be a JPG, PNG, or WebP image.`;
  }
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return `"${file.name}" exceeds the 5 MB file size limit.`;
  }
  return null;
}

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function mapAuthError(err: unknown, context = 'auth'): string {
  const errObj = err as { code?: string; message?: string; customData?: unknown } | null;
  const code = typeof errObj?.code === 'string' ? errObj.code : '';
  const message = err instanceof Error ? err.message : String(err);

  console.error('[DASTAK Auth Error]', {
    context,
    code: code || 'unknown',
    message,
    customData: errObj?.customData ?? null,
  });

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email address or password.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password registration and sign-in are not enabled in Firebase Authentication for this project (auth/operation-not-allowed). Enable the Email/Password sign-in provider in Firebase Console -> Authentication -> Sign-in method.';
    case 'auth/admin-restricted-operation':
      return 'Account creation is currently restricted in Firebase Authentication settings (auth/admin-restricted-operation).';
    case 'auth/unauthorized-domain':
      return 'This domain is not listed under Firebase Authorized Domains (auth/unauthorized-domain). Add this preview domain in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return `Firebase project API configuration mismatch (${code}). Verify firebase-applet-config.json settings.`;
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing login.';
    case 'auth/network-request-failed':
      return 'Network error occurred while contacting Firebase Authentication. Check your internet connection and retry.';
    default:
      return message || 'Authentication failed. Please try again.';
  }
}
