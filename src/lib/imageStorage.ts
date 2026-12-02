import { get, ref, set } from 'firebase/database';
import { auth, hasRealtimeDatabase, rtdb } from './firebase';
import { validateImageFile } from './validation';

export interface CompressedImagePayload {
  dataUrl: string;
  contentType: 'image/jpeg' | 'image/webp';
  width: number;
  height: number;
  byteSize: number;
}

export interface AvatarUploadResult {
  url: string;
  skippedReason?: string;
}

export interface BookingImagesUploadResult {
  refs: string[];
  skippedCount: number;
  skippedReason?: string;
}

export interface AuthorizedBookingImage {
  ref: string;
  dataUrl: string;
}

const avatarMemoryCache = new Map<string, string>();
const RTDB_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, timeoutMs = RTDB_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Image service timed out.'));
    }, timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return 0;
  const b64 = dataUrl.slice(commaIdx + 1);
  return Math.ceil((b64.length * 3) / 4);
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to read image file "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

export async function compressImageForRtdb(
  file: File,
  options: { maxDimension: number; maxBytes: number }
): Promise<CompressedImagePayload> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error(`"${file.name}" has invalid image dimensions.`);
  }

  const scale = Math.min(1, options.maxDimension / Math.max(srcWidth, srcHeight));
  const targetWidth = Math.max(16, Math.round(srcWidth * scale));
  const targetHeight = Math.max(16, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image in this browser.');
  }

  // Fill white background before drawing so PNG transparency flattens cleanly to JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const qualities = [0.82, 0.7, 0.58, 0.45];
  let bestDataUrl = '';
  let bestByteSize = Number.POSITIVE_INFINITY;

  for (const quality of qualities) {
    const candidate = canvas.toDataURL('image/jpeg', quality);
    const bytes = estimateBase64Bytes(candidate);
    bestDataUrl = candidate;
    bestByteSize = bytes;
    if (bytes <= options.maxBytes) {
      break;
    }
  }

  if (bestByteSize > options.maxBytes) {
    throw new Error(
      `"${file.name}" remains larger than ${Math.round(options.maxBytes / 1024)} KB after compression. Choose a smaller photo.`
    );
  }

  return {
    dataUrl: bestDataUrl,
    contentType: 'image/jpeg',
    width: targetWidth,
    height: targetHeight,
    byteSize: bestByteSize,
  };
}

async function validateImageOnServer(
  kind: 'provider-avatar' | 'booking-image',
  payload: CompressedImagePayload
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required before uploading images.');
  }
  const token = await user.getIdToken();
  const resp = await fetch('/api/validate/image-upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      kind,
      contentType: payload.contentType,
      width: payload.width,
      height: payload.height,
      byteSize: payload.byteSize,
      dataUrlLength: payload.dataUrl.length,
    }),
  });

  if (!resp.ok) {
    const errJson = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(errJson.error || 'Server image validation failed.');
  }
}

export async function uploadProviderAvatar(
  userId: string,
  file: File
): Promise<AvatarUploadResult> {
  const fileErr = validateImageFile(file);
  if (fileErr) {
    throw new Error(fileErr);
  }

  if (!hasRealtimeDatabase || !rtdb) {
    return {
      url: '',
      skippedReason:
        'Optional photo upload is currently unavailable; profile saved without a photo.',
    };
  }

  const compressed = await compressImageForRtdb(file, {
    maxDimension: 320,
    maxBytes: 98 * 1024,
  });

  await validateImageOnServer('provider-avatar', compressed);

  try {
    const avatarRef = ref(rtdb, `publicProviderAvatars/${userId}`);
    await withTimeout(
      set(avatarRef, {
        dataUrl: compressed.dataUrl,
        contentType: compressed.contentType,
        width: compressed.width,
        height: compressed.height,
        byteSize: compressed.byteSize,
        updatedAt: Date.now(),
      })
    );
    const logicalRef = `rtdb:publicProviderAvatars/${userId}`;
    avatarMemoryCache.set(logicalRef, compressed.dataUrl);
    return { url: logicalRef };
  } catch {
    return {
      url: '',
      skippedReason:
        'Optional profile photo could not be saved right now; profile details were saved.',
    };
  }
}

export async function fetchProviderAvatarDataUrl(refOrUrl?: string): Promise<string> {
  if (!refOrUrl) return '';
  if (refOrUrl.startsWith('https://') || refOrUrl.startsWith('http://')) {
    return refOrUrl;
  }
  if (!refOrUrl.startsWith('rtdb:publicProviderAvatars/')) {
    return '';
  }

  const cached = avatarMemoryCache.get(refOrUrl);
  if (cached) return cached;

  if (!hasRealtimeDatabase || !rtdb) return '';

  const providerId = refOrUrl.slice('rtdb:publicProviderAvatars/'.length);
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(providerId)) return '';

  try {
    const snap = await withTimeout(
      get(ref(rtdb, `publicProviderAvatars/${providerId}/dataUrl`))
    );
    const val = snap.val();
    if (typeof val === 'string' && val.startsWith('data:image/')) {
      avatarMemoryCache.set(refOrUrl, val);
      return val;
    }
  } catch {
    // Gracefully fall back to default avatar icon if RTDB is unavailable
  }
  return '';
}

export async function uploadBookingImages(params: {
  bookingId: string;
  customerId: string;
  providerId: string;
  files: File[];
}): Promise<BookingImagesUploadResult> {
  if (params.files.length === 0) {
    return { refs: [], skippedCount: 0 };
  }
  if (params.files.length > 5) {
    throw new Error('You can attach up to 5 job pictures per booking.');
  }

  for (const file of params.files) {
    const fileErr = validateImageFile(file);
    if (fileErr) {
      throw new Error(fileErr);
    }
  }

  if (!hasRealtimeDatabase || !rtdb) {
    return {
      refs: [],
      skippedCount: params.files.length,
      skippedReason:
        'Job picture storage is currently unavailable; your booking request was submitted without pictures.',
    };
  }

  const compressedList: CompressedImagePayload[] = [];
  for (const file of params.files) {
    const compressed = await compressImageForRtdb(file, {
      maxDimension: 960,
      maxBytes: 150 * 1024,
    });
    await validateImageOnServer('booking-image', compressed);
    compressedList.push(compressed);
  }

  try {
    const now = Date.now();
    const itemsRecord: Record<
      string,
      CompressedImagePayload & { uploadedAt: number }
    > = {};
    const refs: string[] = [];

    compressedList.forEach((item, idx) => {
      itemsRecord[String(idx)] = {
        dataUrl: item.dataUrl,
        contentType: item.contentType,
        width: item.width,
        height: item.height,
        byteSize: item.byteSize,
        uploadedAt: now,
      };
      refs.push(`rtdb:privateBookingImages/${params.bookingId}/items/${idx}`);
    });

    await withTimeout(
      set(ref(rtdb, `privateBookingImages/${params.bookingId}`), {
        bookingId: params.bookingId,
        customerId: params.customerId,
        providerId: params.providerId,
        createdAt: now,
        items: itemsRecord,
      })
    );

    return { refs, skippedCount: 0 };
  } catch {
    return {
      refs: [],
      skippedCount: compressedList.length,
      skippedReason:
        'Optional job pictures could not be uploaded right now; your booking request was still submitted.',
    };
  }
}

export async function fetchAuthorizedBookingImages(
  bookingId: string,
  pictureRefs: string[]
): Promise<AuthorizedBookingImage[]> {
  if (!pictureRefs || pictureRefs.length === 0) return [];

  const directImages: AuthorizedBookingImage[] = pictureRefs
    .filter((u) => u.startsWith('https://') || u.startsWith('http://'))
    .map((u) => ({ ref: u, dataUrl: u }));

  const rtdbRefs = pictureRefs.filter((u) =>
    u.startsWith(`rtdb:privateBookingImages/${bookingId}/items/`)
  );

  if (rtdbRefs.length === 0 || !hasRealtimeDatabase || !rtdb || !auth.currentUser) {
    return directImages;
  }

  try {
    const token = await auth.currentUser.getIdToken();
    const authResp = await fetch('/api/images/verify-booking-access', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ bookingId }),
    });

    if (!authResp.ok) {
      return directImages;
    }

    const snap = await withTimeout(
      get(ref(rtdb, `privateBookingImages/${bookingId}/items`))
    );
    const items = snap.val() as Record<string, { dataUrl?: string }> | null;
    if (!items || typeof items !== 'object') {
      return directImages;
    }

    const rtdbImages: AuthorizedBookingImage[] = [];
    for (const r of rtdbRefs) {
      const idx = r.split('/').pop() || '';
      const entry = items[idx];
      if (entry?.dataUrl && entry.dataUrl.startsWith('data:image/')) {
        rtdbImages.push({ ref: r, dataUrl: entry.dataUrl });
      }
    }

    return [...directImages, ...rtdbImages];
  } catch {
    return directImages;
  }
}
