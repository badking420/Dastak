import type { CategoryDoc, DurationType } from '../types/dastak';

export const PROJECT_OWNER_EMAIL = 'desktopbadking@gmail.com';

// Only these verified accounts may enter the DASTAK administrator portal.
export const ADMIN_EMAILS = [
  'mirzaabubakarakram@gmail.com',
  'desktopbadking@gmail.com',
] as const;

export const DASTAK_LOGO_PATH = '/assets/aistudio/image_f527faf3.png';

export const PAKISTAN_CITIES = [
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

export const WORKING_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const DURATION_OPTIONS: { value: DurationType; label: string; hint: string }[] = [
  { value: 'Hours', label: 'Hours', hint: 'e.g., 2–4 hours same-day visit' },
  { value: 'One Day', label: 'One Day', hint: 'Full single-day service' },
  { value: 'Two Days', label: 'Two Days', hint: 'Two working days' },
  { value: 'Three or More Days', label: 'Three or More Days', hint: 'Extended multi-day project' },
  { value: 'Custom', label: 'Custom Duration / Date Range', hint: 'Specify exact dates or schedule' },
];

export const INITIAL_CATEGORIES: CategoryDoc[] = [
  {
    id: 'plumbing',
    name: 'Plumbing',
    description: 'Pipe repairs, water tank maintenance, bathroom fittings, leak detection, and motor installation.',
    iconName: 'Droplets',
    isActive: true,
    displayOrder: 1,
  },
  {
    id: 'electrical-work',
    name: 'Electrical Work',
    description: 'Home wiring, UPS & inverter setup, breaker panels, ceiling fans, lighting, and fault diagnostics.',
    iconName: 'Zap',
    isActive: true,
    displayOrder: 2,
  },
  {
    id: 'home-cleaning',
    name: 'Home Cleaning',
    description: 'Deep house cleaning, sofa & carpet wash, kitchen sanitization, and water tank cleaning.',
    iconName: 'Home',
    isActive: true,
    displayOrder: 3,
  },
  {
    id: 'painting',
    name: 'Painting',
    description: 'Interior and exterior wall painting, weather shield coating, distemper, and polish work.',
    iconName: 'Paintbrush',
    isActive: true,
    displayOrder: 4,
  },
  {
    id: 'carpentry',
    name: 'Carpentry',
    description: 'Door and lock fitting, custom wardrobes, kitchen cabinets, furniture repair, and woodwork.',
    iconName: 'Hammer',
    isActive: true,
    displayOrder: 5,
  },
  {
    id: 'air-conditioning-repair',
    name: 'Air Conditioning Repair',
    description: 'Split & inverter AC servicing, gas refilling, installation, uninstallation, and PCB repair.',
    iconName: 'Wind',
    isActive: true,
    displayOrder: 6,
  },
  {
    id: 'appliance-repair',
    name: 'Appliance Repair',
    description: 'Refrigerator, washing machine, microwave, water dispenser, and kitchen appliance repair.',
    iconName: 'Cpu',
    isActive: true,
    displayOrder: 7,
  },
];

export function formatPkr(amount: number): string {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

export function formatWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.startsWith('03') && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith('92')) {
    return digits;
  }
  return digits;
}

export function formatTimestamp(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  const date = ts.toDate();
  return date.toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
