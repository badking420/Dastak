import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'customer' | 'provider' | 'admin';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export type VerificationStatus = 'PENDING_VERIFICATION' | 'APPROVED' | 'REJECTED';

export type DurationType =
  | 'Hours'
  | 'One Day'
  | 'Two Days'
  | 'Three or More Days'
  | 'Custom';

export type BookingStatus =
  | 'Pending Provider Response'
  | 'Declined'
  | 'Quotation Sent'
  | 'Quotation Rejected'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type QuotationStatus = 'Sent' | 'Accepted' | 'Rejected';

export interface UserDoc {
  uid: string;
  role: UserRole;
  fullName: string;
  email: string;
  status: AccountStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CustomerDoc {
  userId: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  city?: string;
  area?: string;
  status: AccountStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProviderDoc {
  userId: string;
  fullName: string;
  profilePictureUrl: string;
  city: string;
  serviceArea: string;
  categories: string[];
  skillsAndExperience: string;
  shortDescription: string;
  yearsOfExperience: number;
  serviceCharges: string;
  availableDays: string[];
  availableHours: string;
  verificationStatus: VerificationStatus;
  accountStatus: AccountStatus;
  completedJobsCount: number;
  averageRating: number;
  reviewsCount: number;
  lastCompletedBookingId?: string;
  lastReviewedBookingId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProviderPrivateDoc {
  userId: string;
  email: string;
  mobileNumber: string;
  cnicNumber: string;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AdminDoc {
  uid: string;
  email: string;
  fullName: string;
  role: 'owner' | 'admin';
  status: 'ACTIVE' | 'SUSPENDED';
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CategoryDoc {
  id: string;
  name: string;
  description: string;
  iconName: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface BookingDoc {
  id: string;
  bookingCode: string;
  customerId: string;
  providerId: string;
  customerName: string;
  providerName: string;
  categoryId: string;
  categoryName: string;
  city: string;
  areaAddress: string;
  workDescription: string;
  additionalInstructions: string;
  pictureUrls: string[];
  durationType: DurationType;
  durationDetails: string;
  status: BookingStatus;
  declineReason?: string;
  paymentMethod: 'Cash on Completion';
  paymentStatus: 'Pending Cash Settlement';
  agreedAmountPkr: number;
  agreedDuration: string;
  activeQuotationId: string;
  hasReview: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
}

export interface BookingContactDoc {
  userId: string;
  bookingId: string;
  phone: string;
  updatedAt: Timestamp;
}

export interface QuotationDoc {
  id: string;
  bookingId: string;
  customerId: string;
  providerId: string;
  amountPkr: number;
  currency: 'PKR';
  estimatedDuration: string;
  workScope: string;
  additionalNotes: string;
  status: QuotationStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ConversationDoc {
  id: string;
  bookingId: string;
  customerId: string;
  providerId: string;
  customerName: string;
  providerName: string;
  lastMessage: string;
  lastSenderId: string;
  lastMessageAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MessageDoc {
  id: string;
  bookingId: string;
  customerId: string;
  providerId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'provider';
  text: string;
  createdAt: Timestamp;
}

export interface ReviewDoc {
  id: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  providerId: string;
  categoryName: string;
  rating: number;
  comment: string;
  isHidden: boolean;
  moderationNote?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ActivityLogDoc {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: 'owner' | 'admin';
  actionType: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: Timestamp;
}
