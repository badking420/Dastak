# DASTAK — Home Service Management System

**Associated with Barani Institute Sahiwal**

DASTAK is a full-stack home services marketplace built with React, Express/Node.js, Tailwind CSS, Firebase Authentication, Cloud Firestore, and optional Firebase Realtime Database image storage compatible with the **no-cost Firebase Spark plan** (no Blaze billing or paid storage required).

---

## Core Features

- **Three Protected Roles**: Customer, Service Provider, and Administrator (public admin registration is disabled; owner-controlled admin provisioning).
- **Provider Verification & CNIC Privacy**: Newly registered providers start in `PENDING_VERIFICATION`. CNIC numbers are stored in an isolated `providers_private` collection readable only by the provider and authorized administrators.
- **Custom PKR Quotations**: Providers review job details, optional job pictures, and flexible durations before sending custom PKR quotations. Bookings become `Confirmed` only when the customer accepts a quotation.
- **Contact Privacy Gate**: Customer and provider phone/WhatsApp details are stored in an isolated subcollection and revealed only after the booking status reaches `Confirmed`, `In Progress`, or `Completed`.
- **Real-Time In-App Chat**: Booking-linked messaging restricted strictly to the booking participants and administrators.
- **Reviews & Ratings**: One rating/review (1–5 stars) per completed booking, with server/rules-enforced rating bounds and administrator moderation.
- **Direct Cash Settlement**: No online payment gateway in v1; agreed PKR amounts are settled directly in cash.
- **Spark-Compatible Image Storage**: Client-side canvas resizing/compression (`imageStorage.ts`) stores optional provider avatars and private booking job pictures in Firebase Realtime Database (`database.rules.json`) with graceful non-blocking fallback when RTDB is not configured.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js + Express (`server.ts`) with `firebase-admin` ID token verification and server-side validation endpoints (`/api/*`)
- **Database & Real-Time**: Firebase Cloud Firestore (`firestore.rules`, `firebase-blueprint.json`)
- **Authentication**: Firebase Authentication (Email/Password + Google Sign-In for Project Owner)
- **Optional Free Image Storage**: Firebase Realtime Database (`database.rules.json`) on the Spark plan

---

## Firebase Setup Instructions (Spark Plan — No Credit Card / No Blaze Required)

1. **Authentication (Email/Password & Google)**:
   - Open [Firebase Console](https://console.firebase.google.com/) for your project (`ai-studio-applet-webapp-9f263`).
   - Navigate to **Authentication -> Sign-in method**.
   - Enable **Email/Password** (required for Customer and Service Provider registration/login).
   - Enable **Google** sign-in (used for Project Owner access via `/admin/login`).
2. **Cloud Firestore & Security Rules**:
   - Firestore is configured in `firebase-applet-config.json`.
   - Security rules are defined in `firestore.rules` and validated against `firebase-blueprint.json`.
3. **Optional Free Image Storage (Firebase Realtime Database on Spark Plan)**:
   - Registration and booking submission work even if Realtime Database is not yet enabled (image uploads are safely optional).
   - To enable optional provider profile pictures and private job pictures on the free Spark plan:
     1. In Firebase Console, open **Build -> Realtime Database -> Create Database**.
     2. Select the **Spark (no-cost)** option and choose a region (for example `asia-southeast1`). Do **not** upgrade to Blaze or enable Firebase Storage.
     3. Paste the rules from `database.rules.json` into the **Realtime Database -> Rules** tab and click **Publish**.
     4. Add `VITE_FIREBASE_DATABASE_URL="https://<your-database-url>"` to your environment variables (see `.env.example`) and restart the server.
4. **Administrator Access**:
   - Public administrator registration is disabled.
   - The Project Owner signs in via `/admin/login` using verified Google Sign-In, which initializes their owner record in `/admins/{uid}`.
   - Additional admins can then be authorized from **Admin Panel -> Admin Management** using their Firebase Auth UID.

---

## Local Development & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Environment variables**:
   - Review `.env.example`. Do **not** commit real secrets or `.env` files to GitHub.
3. **Run development server** (Express + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
4. **Type-check, lint rules, build, and run production server**:
   ```bash
   npm run lint
   npx eslint firestore.rules
   npm run build
   npm start
   ```

---

## GitHub Synchronization & Deployment Notes

- Never commit `.env`, service account JSON keys, or private credentials to GitHub.
- Synchronizing source code to GitHub provides version control only; hosting the live web application requires deploying the built full-stack Node.js server and Firebase security rules (`firestore.rules` and optional `database.rules.json`) separately.
