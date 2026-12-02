/**
 * DASTAK Firestore Security Rules - Dirty Dozen Payload Verification Spec
 *
 * Run against Firebase Emulator Suite (@firebase/rules-unit-testing) when testing locally:
 *   firebase emulators:start --only firestore
 *
 * All 12 adversarial payloads listed below MUST result in PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: string;
  title: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    title: 'Self-Admin Escalation on User Registration',
    collectionPath: 'users/attacker_uid',
    operation: 'create',
    actor: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      role: 'admin',
      fullName: 'Attacker',
      email: 'attacker@example.com',
      status: 'ACTIVE',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Unauthorized Admin Registry Write',
    collectionPath: 'admins/attacker_uid',
    operation: 'create',
    actor: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      email: 'attacker@example.com',
      fullName: 'Fake Admin',
      role: 'owner',
      status: 'ACTIVE',
      createdBy: 'attacker_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Email Spoofing Attack (Unverified Owner Email)',
    collectionPath: 'admins/spoof_uid',
    operation: 'create',
    actor: { uid: 'spoof_uid', email: 'desktopbadking@gmail.com', email_verified: false },
    payload: {
      uid: 'spoof_uid',
      email: 'desktopbadking@gmail.com',
      fullName: 'Spoofed Owner',
      role: 'owner',
      status: 'ACTIVE',
      createdBy: 'spoof_uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'CNIC Snooping by Customer',
    collectionPath: 'providers_private/provider_1',
    operation: 'get',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'Pre-Confirmation Phone Snooping',
    collectionPath: 'bookings/booking_pending/contacts/customer',
    operation: 'get',
    actor: { uid: 'provider_1', email: 'prov@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'Booking Request Targeting Unapproved Provider',
    collectionPath: 'bookings/booking_bad',
    operation: 'create',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    payload: {
      bookingCode: 'DST-999999',
      customerId: 'customer_1',
      providerId: 'provider_pending',
      status: 'Pending Provider Response',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'Provider Self-Approval Attempt',
    collectionPath: 'providers/provider_1',
    operation: 'update',
    actor: { uid: 'provider_1', email: 'prov@example.com', email_verified: true },
    payload: {
      verificationStatus: 'APPROVED',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Fake Completed Jobs Count Inflation',
    collectionPath: 'providers/provider_1',
    operation: 'update',
    actor: { uid: 'provider_1', email: 'prov@example.com', email_verified: true },
    payload: {
      completedJobsCount: 500,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Provider Auto-Confirming Booking Without Customer Quotation Acceptance',
    collectionPath: 'bookings/booking_1',
    operation: 'update',
    actor: { uid: 'provider_1', email: 'prov@example.com', email_verified: true },
    payload: {
      status: 'Confirmed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Premature or Duplicate Review Submission',
    collectionPath: 'reviews/booking_in_progress',
    operation: 'create',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    payload: {
      bookingId: 'booking_in_progress',
      customerId: 'customer_1',
      providerId: 'provider_1',
      rating: 5,
      comment: 'Trying to review before job completion',
      isHidden: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Shadow / Ghost Field Injection',
    collectionPath: 'bookings/booking_1',
    operation: 'update',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    payload: {
      isVerified: true,
      freeCredits: 999,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Chat Eavesdropping by Unrelated User',
    collectionPath: 'conversations/booking_1/messages/msg_1',
    operation: 'get',
    actor: { uid: 'stranger_uid', email: 'stranger@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-13',
    title: 'Raw Base64 Data URL Injection into Firestore Booking',
    collectionPath: 'bookings/booking_bad_img',
    operation: 'create',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    payload: {
      bookingCode: 'DST-123456',
      customerId: 'customer_1',
      providerId: 'provider_approved',
      pictureUrls: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD'],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-14',
    title: 'Rating Tampering Beyond Submitted Review Bounds',
    collectionPath: 'providers/provider_1',
    operation: 'update',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    payload: {
      reviewsCount: 1,
      averageRating: 5.0,
      lastReviewedBookingId: 'booking_1_star_review',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-15',
    title: 'Orphaned Booking Confirmation Without Quotation Acceptance',
    collectionPath: 'bookings/booking_quoted',
    operation: 'update',
    actor: { uid: 'customer_1', email: 'cust@example.com', email_verified: true },
    payload: {
      status: 'Confirmed',
      agreedAmountPkr: 1000,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-16',
    title: 'Oversized Unvalidated Array Elements in Provider Categories',
    collectionPath: 'providers/provider_1',
    operation: 'update',
    actor: { uid: 'provider_1', email: 'prov@example.com', email_verified: true },
    payload: {
      categories: ['Plumbing', 'a'.repeat(500)],
    },
    expected: 'PERMISSION_DENIED',
  },
];
