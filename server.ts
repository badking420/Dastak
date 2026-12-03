import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp, cert } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseWebConfig {
  projectId: string;
  firestoreDatabaseId?: string;
  apiKey?: string;
  databaseURL?: string;
}

function loadFirebaseConfig(): FirebaseWebConfig | null {
  try {
    const candidatePaths = [
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
      path.resolve(__dirname, 'firebase-applet-config.json'),
    ];
    const configPath = candidatePaths.find((candidate) => fs.existsSync(candidate));
    if (!configPath) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseWebConfig;
    if (!parsed.projectId || parsed.projectId === 'remixed-project-id') return null;
    return parsed;
  } catch {
    return null;
  }
}

const firebaseConfig = loadFirebaseConfig();
const projectId = firebaseConfig?.projectId ?? null;
const firestoreDatabaseId = firebaseConfig?.firestoreDatabaseId || '(default)';

function initializeFirebaseAdmin() {
  if (!projectId) return null;

  try {
    if (getAdminApps().length > 0) return getAdminApp();

    // Netlify does not provide Google Application Default Credentials automatically.
    // Configure FIREBASE_SERVICE_ACCOUNT_JSON in Netlify environment variables.
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (serviceAccountJson) {
      const serviceAccount = JSON.parse(serviceAccountJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (
        serviceAccount.project_id !== projectId ||
        !serviceAccount.client_email ||
        !serviceAccount.private_key
      ) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON does not match the configured Firebase project.');
      }
      return initializeAdminApp({
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key.replace(/\\\\n/g, '\\n'),
        }),
        projectId,
      });
    }

    // Works on Google-hosted runtimes with Application Default Credentials.
    return initializeAdminApp({ projectId });
  } catch (error) {
    console.error('[DASTAK Firebase Admin] Initialization failed:', error);
    return null;
  }
}

const adminApp = initializeFirebaseAdmin();

const PROJECT_OWNER_EMAIL = 'desktopbadking@gmail.com';

const PAKISTAN_CITIES = [
  'Sahiwal',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Multan',
  'Faisalabad',
  'Karachi',
  'Gujranwala',
  'Sialkot',
  'Bahawalpur',
  'Sargodha',
  'Okara',
  'Pakpattan',
  'Vehari',
  'Khanewal',
  'Peshawar',
  'Quetta',
  'Hyderabad',
];

const INITIAL_CATEGORIES = [
  {
    id: 'plumbing',
    name: 'Plumbing',
    description: 'Pipe repairs, water tank maintenance, bathroom fittings, leak detection, and motor installation.',
    iconName: 'Droplets',
    displayOrder: 1,
  },
  {
    id: 'electrical-work',
    name: 'Electrical Work',
    description: 'Home wiring, UPS & inverter setup, breaker panels, ceiling fans, lighting, and fault diagnostics.',
    iconName: 'Zap',
    displayOrder: 2,
  },
  {
    id: 'home-cleaning',
    name: 'Home Cleaning',
    description: 'Deep house cleaning, sofa & carpet wash, kitchen sanitization, and water tank cleaning.',
    iconName: 'Home',
    displayOrder: 3,
  },
  {
    id: 'painting',
    name: 'Painting',
    description: 'Interior and exterior wall painting, weather shield coating, distemper, and polish work.',
    iconName: 'Paintbrush',
    displayOrder: 4,
  },
  {
    id: 'carpentry',
    name: 'Carpentry',
    description: 'Door and lock fitting, custom wardrobes, kitchen cabinets, furniture repair, and woodwork.',
    iconName: 'Hammer',
    displayOrder: 5,
  },
  {
    id: 'air-conditioning-repair',
    name: 'Air Conditioning Repair',
    description: 'Split & inverter AC servicing, gas refilling, installation, uninstallation, and PCB repair.',
    iconName: 'Wind',
    displayOrder: 6,
  },
  {
    id: 'appliance-repair',
    name: 'Appliance Repair',
    description: 'Refrigerator, washing machine, microwave, water dispenser, and kitchen appliance repair.',
    iconName: 'Cpu',
    displayOrder: 7,
  },
];

interface AuthenticatedRequest extends express.Request {
  idToken?: string;
  authUser?: {
    uid: string;
    email: string | null;
    emailVerified: boolean;
  };
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function isValidMobile(mobile: string): boolean {
  const cleaned = mobile.replace(/[\s-]/g, '');
  return /^(\+92|0)?3[0-9]{9}$/.test(cleaned);
}

function isValidCnic(cnic: string): boolean {
  return /^[0-9]{5}-[0-9]{7}-[0-9]$/.test(cnic);
}

function isValidDocId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  if (!adminApp) {
    res.status(503).json({ error: 'Firebase project is not configured on the server.' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
    req.idToken = idToken;
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified: decoded.email_verified === true,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Authentication token verification failed or expired.' });
  }
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Basic security headers (compatible with AI Studio preview iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'dastak-home-services-api',
      firebaseConfigured: Boolean(adminApp),
      projectId,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/validate/customer-registration', (req, res) => {
    const body = req.body ?? {};
    const errors: Record<string, string> = {};

    const fullName = sanitizeText(body.fullName, 100);
    const mobileNumber = sanitizeText(body.mobileNumber, 20);
    const email = sanitizeText(body.email, 150).toLowerCase();

    if (fullName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!isValidMobile(mobileNumber)) {
      errors.mobileNumber = 'Enter a valid Pakistani mobile number (e.g., 0300-1234567).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Enter a valid email address.';
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ valid: false, errors });
      return;
    }

    res.json({
      valid: true,
      sanitized: {
        fullName,
        mobileNumber,
        email,
      },
    });
  });

  app.get('/api/reference-data', (_req, res) => {
    res.json({
      cities: PAKISTAN_CITIES,
      initialCategories: INITIAL_CATEGORIES,
    });
  });

  app.post('/api/auth/verify-session', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    res.json({
      uid: user.uid,
      email: user.email,
      emailVerified: user.emailVerified,
      isProjectOwner: Boolean(
        user.email &&
          user.email.toLowerCase() === PROJECT_OWNER_EMAIL.toLowerCase() &&
          user.emailVerified
      ),
    });
  });

  app.post('/api/validate/image-upload', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const kind = sanitizeText(body.kind, 32);
    const contentType = sanitizeText(body.contentType, 40);
    const width = Number(body.width);
    const height = Number(body.height);
    const byteSize = Number(body.byteSize);
    const dataUrlLength = Number(body.dataUrlLength);

    if (kind !== 'provider-avatar' && kind !== 'booking-image') {
      res.status(400).json({ valid: false, error: 'Invalid image upload type.' });
      return;
    }

    if (contentType !== 'image/jpeg' && contentType !== 'image/webp') {
      res.status(400).json({ valid: false, error: 'Only compressed JPEG or WebP images are permitted.' });
      return;
    }

    const maxDim = kind === 'provider-avatar' ? 512 : 1280;
    const maxBytes = kind === 'provider-avatar' ? 110000 : 165000;
    const maxDataUrlLen = kind === 'provider-avatar' ? 150000 : 220000;

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width < 16 ||
      height < 16 ||
      width > maxDim ||
      height > maxDim
    ) {
      res.status(400).json({ valid: false, error: `Image dimensions must be between 16px and ${maxDim}px.` });
      return;
    }

    if (!Number.isFinite(byteSize) || byteSize <= 0 || byteSize > maxBytes) {
      res.status(400).json({
        valid: false,
        error: `Compressed image exceeds the ${Math.round(maxBytes / 1024)} KB limit.`,
      });
      return;
    }

    if (!Number.isFinite(dataUrlLength) || dataUrlLength <= 0 || dataUrlLength > maxDataUrlLen) {
      res.status(400).json({ valid: false, error: 'Encoded image payload exceeds permitted size.' });
      return;
    }

    res.json({ valid: true, uid: req.authUser!.uid, kind });
  });

  app.post(
    '/api/images/verify-booking-access',
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res) => {
      const bookingId = sanitizeText(req.body?.bookingId, 128);
      if (!isValidDocId(bookingId)) {
        res.status(400).json({ authorized: false, error: 'Invalid booking identifier.' });
        return;
      }

      if (!projectId || !req.idToken) {
        res.status(503).json({ authorized: false, error: 'Firebase project is not configured.' });
        return;
      }

      const user = req.authUser!;
      const isVerifiedOwner = Boolean(
        user.email &&
          user.email.toLowerCase() === PROJECT_OWNER_EMAIL.toLowerCase() &&
          user.emailVerified
      );

      try {
        // Query Firestore REST API with the caller's verified Firebase ID token so Firestore Security Rules
        // strictly enforce participant/admin access on the server.
        const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          projectId
        )}/databases/${encodeURIComponent(
          firestoreDatabaseId
        )}/documents/bookings/${encodeURIComponent(bookingId)}`;

        const fsResp = await fetch(docUrl, {
          headers: {
            Authorization: `Bearer ${req.idToken}`,
          },
        });

        if (fsResp.status === 403 || fsResp.status === 401) {
          res.status(403).json({
            authorized: false,
            error: 'Access denied: you are not authorized to view images for this booking.',
          });
          return;
        }
        if (fsResp.status === 404) {
          res.status(404).json({ authorized: false, error: 'Booking record not found.' });
          return;
        }
        if (!fsResp.ok) {
          res.status(502).json({
            authorized: false,
            error: 'Unable to verify booking ownership right now.',
          });
          return;
        }

        const docJson = (await fsResp.json()) as {
          fields?: {
            customerId?: { stringValue?: string };
            providerId?: { stringValue?: string };
          };
        };

        const customerId = docJson.fields?.customerId?.stringValue || '';
        const providerId = docJson.fields?.providerId?.stringValue || '';
        const isParticipant = customerId === user.uid || providerId === user.uid;

        let isDelegatedAdmin = false;
        if (!isParticipant && !isVerifiedOwner) {
          const adminUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
            projectId
          )}/databases/${encodeURIComponent(
            firestoreDatabaseId
          )}/documents/admins/${encodeURIComponent(user.uid)}`;
          const adminResp = await fetch(adminUrl, {
            headers: { Authorization: `Bearer ${req.idToken}` },
          });
          if (adminResp.ok) {
            const adminJson = (await adminResp.json()) as {
              fields?: { status?: { stringValue?: string } };
            };
            isDelegatedAdmin = adminJson.fields?.status?.stringValue === 'ACTIVE';
          }
        }

        if (!isParticipant && !isVerifiedOwner && !isDelegatedAdmin) {
          res.status(403).json({
            authorized: false,
            error: 'Access denied: only the booking customer, provider, or admin may view job images.',
          });
          return;
        }

        res.json({
          authorized: true,
          bookingId,
          role: customerId === user.uid ? 'customer' : providerId === user.uid ? 'provider' : 'admin',
        });
      } catch {
        res.status(502).json({
          authorized: false,
          error: 'Unable to verify booking ownership with Firestore.',
        });
      }
    }
  );

  app.post('/api/validate/provider-registration', (req, res) => {
    const body = req.body ?? {};
    const errors: Record<string, string> = {};

    const fullName = sanitizeText(body.fullName, 100);
    const mobileNumber = sanitizeText(body.mobileNumber, 20);
    const email = sanitizeText(body.email, 150);
    const cnicNumber = sanitizeText(body.cnicNumber, 15);
    const city = sanitizeText(body.city, 80);
    const serviceArea = sanitizeText(body.serviceArea, 250);
    const skillsAndExperience = sanitizeText(body.skillsAndExperience, 1500);
    const shortDescription = sanitizeText(body.shortDescription, 1000);
    const serviceCharges = sanitizeText(body.serviceCharges, 200);
    const availableHours = sanitizeText(body.availableHours, 120);
    const yearsOfExperience = Number(body.yearsOfExperience);

    const categories = Array.isArray(body.categories)
      ? body.categories.map((c: unknown) => sanitizeText(c, 80)).filter(Boolean)
      : [];
    const availableDays = Array.isArray(body.availableDays)
      ? body.availableDays.map((d: unknown) => sanitizeText(d, 20)).filter(Boolean)
      : [];

    if (fullName.length < 2) errors.fullName = 'Full name must be at least 2 characters.';
    if (!isValidMobile(mobileNumber)) errors.mobileNumber = 'Enter a valid Pakistani mobile number (e.g., 0300-1234567).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
    if (!isValidCnic(cnicNumber)) errors.cnicNumber = 'CNIC must match XXXXX-XXXXXXX-X format.';
    if (city.length < 2) errors.city = 'Select or enter a city.';
    if (serviceArea.length < 2) errors.serviceArea = 'Enter your service area or complete location.';
    if (categories.length === 0) errors.categories = 'Select at least one service category.';
    if (categories.length > 10) errors.categories = 'Select up to 10 service categories.';
    if (skillsAndExperience.length < 5) errors.skillsAndExperience = 'Describe your skills and experience (at least 5 characters).';
    if (shortDescription.length < 10) errors.shortDescription = 'Short introduction must be at least 10 characters.';
    if (!Number.isFinite(yearsOfExperience) || yearsOfExperience < 0 || yearsOfExperience > 70) {
      errors.yearsOfExperience = 'Years of experience must be between 0 and 70.';
    }
    if (serviceCharges.length < 2) errors.serviceCharges = 'Specify your service charges or starting fee.';
    if (availableDays.length === 0) errors.availableDays = 'Select at least one working day.';
    if (availableHours.length < 2) errors.availableHours = 'Specify your available working hours.';

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ valid: false, errors });
      return;
    }

    res.json({
      valid: true,
      sanitized: {
        fullName,
        mobileNumber,
        email,
        cnicNumber,
        city,
        serviceArea,
        categories: categories.slice(0, 10),
        skillsAndExperience,
        shortDescription,
        yearsOfExperience,
        serviceCharges,
        availableDays: availableDays.slice(0, 7),
        availableHours,
      },
    });
  });

  app.post('/api/validate/booking', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const errors: Record<string, string> = {};

    const fullName = sanitizeText(body.fullName, 100);
    const mobileNumber = sanitizeText(body.mobileNumber, 20);
    const city = sanitizeText(body.city, 80);
    const areaAddress = sanitizeText(body.areaAddress, 300);
    const categoryId = sanitizeText(body.categoryId, 128);
    const categoryName = sanitizeText(body.categoryName, 80);
    const workDescription = sanitizeText(body.workDescription, 2000);
    const additionalInstructions = sanitizeText(body.additionalInstructions, 1000);
    const durationType = sanitizeText(body.durationType, 40);
    const durationDetails = sanitizeText(body.durationDetails, 200);

    const allowedDurations = ['Hours', 'One Day', 'Two Days', 'Three or More Days', 'Custom'];

    if (fullName.length < 2) errors.fullName = 'Full name is required.';
    if (!isValidMobile(mobileNumber)) errors.mobileNumber = 'Enter a valid Pakistani mobile number.';
    if (city.length < 2) errors.city = 'City is required.';
    if (areaAddress.length < 4) errors.areaAddress = 'Complete area / address is required.';
    if (!categoryId || categoryName.length < 2) errors.categoryId = 'Select a service category.';
    if (workDescription.length < 10) errors.workDescription = 'Please describe the problem or work in at least 10 characters.';
    if (!allowedDurations.includes(durationType)) errors.durationType = 'Select a valid duration option.';
    if (durationDetails.length < 1) errors.durationDetails = 'Provide duration details or dates.';

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ valid: false, errors });
      return;
    }

    const randomCode = `DST-${Math.floor(100000 + Math.random() * 900000)}`;
    res.json({
      valid: true,
      bookingCode: randomCode,
      sanitized: {
        fullName,
        mobileNumber,
        city,
        areaAddress,
        categoryId,
        categoryName,
        workDescription,
        additionalInstructions,
        durationType,
        durationDetails,
      },
    });
  });

  app.post('/api/validate/quotation', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const errors: Record<string, string> = {};

    const amountPkr = Number(body.amountPkr);
    const estimatedDuration = sanitizeText(body.estimatedDuration, 200);
    const workScope = sanitizeText(body.workScope, 1500);
    const additionalNotes = sanitizeText(body.additionalNotes, 1000);

    if (!Number.isFinite(amountPkr) || amountPkr <= 0 || amountPkr > 100000000) {
      errors.amountPkr = 'Quoted amount must be a valid positive PKR amount.';
    }
    if (estimatedDuration.length < 2) {
      errors.estimatedDuration = 'Estimated job duration is required.';
    }
    if (workScope.length < 5) {
      errors.workScope = 'Work description / scope must be at least 5 characters.';
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ valid: false, errors });
      return;
    }

    res.json({
      valid: true,
      sanitized: {
        amountPkr: Math.round(amountPkr),
        currency: 'PKR',
        estimatedDuration,
        workScope,
        additionalNotes,
      },
    });
  });

  // API-only Express app: Netlify Functions and the standalone Node server both use this.
  return app;
}

async function startServer() {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DASTAK server running on http://0.0.0.0:${port}`);
  });
}

if (!process.env.NETLIFY && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  startServer().catch((err) => {
    console.error('Failed to start DASTAK server:', err);
    process.exit(1);
  });
}
