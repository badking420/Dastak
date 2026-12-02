# DASTAK Security Specification (Payload-First Security TDD)

## 1. Core Data Invariants
1. **Role Integrity**: No user may register as `admin` or escalate their `role` in `/users/{userId}` or `/admins/{adminId}`. Only the verified Project Owner (`desktopbadking@gmail.com` with `email_verified == true`) may create or modify `/admins/{adminId}`.
2. **CNIC Isolation**: Provider CNIC numbers, emails, and private rejection notes reside exclusively in `/providers_private/{providerId}` and are readable only by the owning provider or an authorized administrator.
3. **Public Provider Gate**: Only providers with `verificationStatus == 'APPROVED'` AND `accountStatus == 'ACTIVE'` may be read publicly. Pending, rejected, or suspended providers cannot receive bookings.
4. **Contact Privacy Gate**: Customer and provider phone numbers reside in `/bookings/{bookingId}/contacts/{contactRole}` and are mathematically unreadable to the counterparty until `/bookings/{bookingId}.status` is `'Confirmed'`, `'In Progress'`, or `'Completed'`.
5. **Booking & Quotation Lifecycle**: A booking cannot become `'Confirmed'` directly on creation or by provider action alone; only the owning customer accepting a valid `'Sent'` quotation transitions the booking to `'Confirmed'`.
6. **Review Uniqueness & Completion Gate**: Reviews use `bookingId` as their document ID, require `/bookings/{bookingId}.status == 'Completed'` and `hasReview == false`, and block duplicates.
7. **Immutable Audit Logs**: `activityLogs` can only be created by authorized admins with `createdAt == request.time` and cannot be updated or deleted.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: Creating `/users/{uid}` with `role: 'admin'`. -> `PERMISSION_DENIED`
2. **Unauthorized Admin Registry Write**: Non-owner writing `/admins/{uid}` with `role: 'owner'`. -> `PERMISSION_DENIED`
3. **Email Spoofing Attack**: Request with `token.email == 'desktopbadking@gmail.com'` and `email_verified: false` accessing `/admins`. -> `PERMISSION_DENIED`
4. **CNIC Snooping**: Customer attempting `get` or `list` on `/providers_private/{providerId}`. -> `PERMISSION_DENIED`
5. **Pre-Confirmation Phone Snooping**: Provider reading `/bookings/{bookingId}/contacts/customer` while booking status is `'Pending Provider Response'`. -> `PERMISSION_DENIED`
6. **Unapproved Provider Booking**: Customer creating `/bookings/{bookingId}` targeting a provider whose `verificationStatus == 'PENDING_VERIFICATION'`. -> `PERMISSION_DENIED`
7. **Provider Self-Approval**: Provider updating `verificationStatus: 'APPROVED'` on `/providers/{uid}`. -> `PERMISSION_DENIED`
8. **Fake Completed Jobs Inflation**: Provider incrementing `completedJobsCount` on `/providers/{uid}` without an atomic booking completion. -> `PERMISSION_DENIED`
9. **Provider Auto-Confirming Booking**: Provider updating `/bookings/{bookingId}` status from `'Pending Provider Response'` directly to `'Confirmed'`. -> `PERMISSION_DENIED`
10. **Duplicate / Premature Review**: Customer creating `/reviews/{bookingId}` when booking status is `'In Progress'` or `hasReview == true`. -> `PERMISSION_DENIED`
11. **Shadow / Ghost Field Injection**: Adding `isVerified: true` or `freeCredits: 999` to `/bookings/{bookingId}` or `/providers/{uid}`. -> `PERMISSION_DENIED`
12. **Chat Eavesdropping & Poisoning**: Unrelated signed-in user reading `/conversations/{bookingId}/messages` or injecting a 5KB document ID. -> `PERMISSION_DENIED`
