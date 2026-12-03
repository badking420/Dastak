import { useEffect, useState } from 'react';
import { Lock, ShieldAlert, Upload, User, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';
import { useCategories } from '../../hooks/useCategories';
import { DASTAK_LOGO_PATH, PAKISTAN_CITIES, WORKING_DAYS } from '../../lib/constants';
import {
  formatCnicInput,
  isValidCnic,
  isValidEmail,
  isValidMobile,
  validateImageFile,
  validatePassword,
} from '../../lib/validation';

export function CustomerRegisterPage() {
  const { registerCustomer } = useAuth();
  const { navigate } = useRouter();

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!isValidMobile(mobileNumber)) {
      setError('Please enter a valid Pakistani mobile number (e.g., 0300-1234567).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerCustomer({
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        password,
      });
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <img
            src={DASTAK_LOGO_PATH}
            alt="DASTAK Logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-[#0D274D]">
              Customer Registration
            </h1>
            <p className="text-xs text-slate-500">
              Create your DASTAK customer account
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800 space-y-2">
            <p>{error}</p>
            {error.includes('auth/operation-not-allowed') && (
              <p className="text-xs text-rose-700 border-t border-rose-200 pt-2">
                Project setup required: open Firebase Console for{' '}
                <span className="font-mono-tabular font-semibold">
                  ai-studio-applet-webapp-9f263
                </span>{' '}
                → Authentication → Sign-in method → enable{' '}
                <strong>Email/Password</strong>, and ensure this preview domain is under
                Authentication → Settings → Authorized domains.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="cust-reg-name"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Full Name *
            </label>
            <input
              id="cust-reg-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Ahmad Raza"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <label
              htmlFor="cust-reg-mobile"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Mobile Number *
            </label>
            <input
              id="cust-reg-mobile"
              name="mobileNumber"
              type="tel"
              autoComplete="tel"
              required
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="0300-1234567"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <label
              htmlFor="cust-reg-email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email Address *
            </label>
            <input
              id="cust-reg-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <label
              htmlFor="cust-reg-password"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Password *
            </label>
            <input
              id="cust-reg-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, letters & numbers"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <label
              htmlFor="cust-reg-confirm-password"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Confirm Password *
            </label>
            <input
              id="cust-reg-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Customer Account'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 text-center text-sm text-slate-600 space-y-2">
          <p>
            Already have a customer account?{' '}
            <button
              type="button"
              onClick={() => navigate('/login/customer')}
              className="text-[#0D274D] font-medium hover:underline cursor-pointer"
            >
              Sign In
            </button>
          </p>
          <p>
            Looking to offer services?{' '}
            <button
              type="button"
              onClick={() => navigate('/register/provider')}
              className="text-[#B07D3C] font-medium hover:underline cursor-pointer"
            >
              Provider Registration
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function CustomerLoginPage() {
  const { loginWithEmail } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email) || !password) {
      setError('Enter a valid email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password, 'customer');
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <img
            src={DASTAK_LOGO_PATH}
            alt="DASTAK Logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-[#0D274D]">
              Customer Login
            </h1>
            <p className="text-xs text-slate-500">
              Sign in to manage bookings & quotations
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800 space-y-2">
            <p>{error}</p>
            {error.includes('auth/operation-not-allowed') && (
              <p className="text-xs text-rose-700 border-t border-rose-200 pt-2">
                Project setup required: open Firebase Console for{' '}
                <span className="font-mono-tabular font-semibold">
                  ai-studio-applet-webapp-9f263
                </span>{' '}
                → Authentication → Sign-in method → enable{' '}
                <strong>Email/Password</strong>.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="cust-login-email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email Address
            </label>
            <input
              id="cust-login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="cust-login-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="text-xs text-[#0D274D] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <input
              id="cust-login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 text-center text-sm text-slate-600 space-y-2">
          <p>
            New to DASTAK?{' '}
            <button
              type="button"
              onClick={() => navigate('/register/customer')}
              className="text-[#0D274D] font-medium hover:underline cursor-pointer"
            >
              Register as Customer
            </button>
          </p>
          <p>
            Service Provider?{' '}
            <button
              type="button"
              onClick={() => navigate('/login/provider')}
              className="text-[#B07D3C] font-medium hover:underline cursor-pointer"
            >
              Provider Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ProviderRegisterPage() {
  const { registerProvider } = useAuth();
  const { navigate } = useRouter();
  const { categories } = useCategories();

  const [fullName, setFullName] = useState('');
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cnicNumber, setCnicNumber] = useState('');
  const [city, setCity] = useState('Sahiwal');
  const [serviceArea, setServiceArea] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [skillsAndExperience, setSkillsAndExperience] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('1');
  const [serviceCharges, setServiceCharges] = useState('');
  const [availableDays, setAvailableDays] = useState<string[]>([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ]);
  const [availableHours, setAvailableHours] = useState('9:00 AM - 6:00 PM');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    const fileErr = validateImageFile(file);
    if (fileErr) {
      setError(fileErr);
      return;
    }
    setError('');
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setProfileFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const removeProfilePhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setProfileFile(null);
    setPreviewUrl('');
  };

  const toggleCategory = (catName: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(catName)) {
        return prev.filter((c) => c !== catName);
      }
      if (prev.length >= 10) {
        setError('You can select up to 10 service categories.');
        return prev;
      }
      setError('');
      return [...prev, catName];
    });
  };

  const toggleDay = (day: string) => {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!isValidMobile(mobileNumber)) {
      setError('Enter a valid Pakistani mobile number (e.g., 0300-1234567).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!isValidCnic(cnicNumber)) {
      setError('CNIC must follow the 13-digit XXXXX-XXXXXXX-X format.');
      return;
    }
    if (!city.trim() || serviceArea.trim().length < 2) {
      setError('City and complete service area are required.');
      return;
    }
    if (selectedCategories.length === 0) {
      setError('Select at least one service category.');
      return;
    }
    if (skillsAndExperience.trim().length < 5) {
      setError('Please describe your skills and experience (at least 5 characters).');
      return;
    }
    if (shortDescription.trim().length < 10) {
      setError('Short introduction must be at least 10 characters.');
      return;
    }
    const expNum = Number(yearsOfExperience);
    if (!Number.isFinite(expNum) || expNum < 0 || expNum > 70) {
      setError('Years of experience must be between 0 and 70.');
      return;
    }
    if (serviceCharges.trim().length < 2) {
      setError('Specify your standard service charges or quotation policy.');
      return;
    }
    if (availableDays.length === 0) {
      setError('Select at least one available working day.');
      return;
    }
    if (availableHours.trim().length < 2) {
      setError('Specify your available working hours.');
      return;
    }

    setSubmitting(true);
    try {
      await registerProvider({
        fullName: fullName.trim(),
        profilePictureFile: profileFile,
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        password,
        cnicNumber: cnicNumber.trim(),
        city: city.trim(),
        serviceArea: serviceArea.trim(),
        categories: selectedCategories,
        skillsAndExperience: skillsAndExperience.trim(),
        shortDescription: shortDescription.trim(),
        yearsOfExperience: expNum,
        serviceCharges: serviceCharges.trim(),
        availableDays,
        availableHours: availableHours.trim(),
      });
      navigate('/provider/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Provider registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-200 mb-6">
          <img
            src={DASTAK_LOGO_PATH}
            alt="DASTAK Logo"
            referrerPolicy="no-referrer"
            className="w-12 h-12 object-contain"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0D274D]">
              Service Provider Registration
            </h1>
            <p className="text-sm text-slate-600">
              All new applications enter Pending Verification for Administrator CNIC
              review before appearing publicly.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800 space-y-2">
            <p>{error}</p>
            {error.includes('auth/operation-not-allowed') && (
              <p className="text-xs text-rose-700 border-t border-rose-200 pt-2">
                Project setup required: open Firebase Console for{' '}
                <span className="font-mono-tabular font-semibold">
                  ai-studio-applet-webapp-9f263
                </span>{' '}
                → Authentication → Sign-in method → enable{' '}
                <strong>Email/Password</strong>, and ensure this preview domain is under
                Authentication → Settings → Authorized domains.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Profile Picture + Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 flex items-center gap-4 p-4 bg-[#F8FAFC] border border-slate-200 rounded-md">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Profile preview"
                  className="w-16 h-16 rounded-md object-cover border border-slate-300 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-md bg-white border border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                  <User className="w-7 h-7" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium text-slate-800 mb-1">
                  Profile Picture (Optional · JPG, PNG, WebP · Auto-compressed)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{profileFile ? profileFile.name : 'Choose Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  {profileFile && (
                    <button
                      type="button"
                      onClick={removeProfilePhoto}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-rose-200 bg-white text-rose-700 rounded text-xs font-medium hover:bg-rose-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                1. Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Muhammad Usman"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                2. Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="0300-1234567"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                3. Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="provider@example.com"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                4. CNIC Number * (Admin Verification Only)
              </label>
              <input
                type="text"
                required
                value={cnicNumber}
                onChange={(e) => setCnicNumber(formatCnicInput(e.target.value))}
                placeholder="36502-1234567-1"
                maxLength={15}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Lock className="w-3 h-3 shrink-0" />
                Private: visible only to authorized administrators.
              </p>
            </div>

            <div>
              <label
                htmlFor="prov-reg-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                5. Password *
              </label>
              <input
                id="prov-reg-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, letters & numbers"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label
                htmlFor="prov-reg-confirm-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Confirm Password *
              </label>
              <input
                id="prov-reg-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                6. City *
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                7. Area / Complete Service Location *
              </label>
              <input
                type="text"
                required
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                placeholder="e.g., Farid Town, Scheme No. 3, Sahiwal"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>
          </div>

          {/* 8. Service Categories */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              8. Service Categories * (Select all that apply)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {categories.map((cat) => {
                const checked = selectedCategories.includes(cat.name);
                return (
                  <label
                    key={cat.id}
                    className={`flex items-center gap-2 p-2.5 border rounded-md text-sm cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#0D274D]/5 border-[#0D274D] text-[#0D274D] font-medium'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat.name)}
                      className="rounded border-slate-300 text-[#0D274D]"
                    />
                    <span className="truncate">{cat.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 9 & 10: Skills + Short Intro */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                9. Skills and Experience *
              </label>
              <textarea
                required
                rows={3}
                value={skillsAndExperience}
                onChange={(e) => setSkillsAndExperience(e.target.value)}
                placeholder="List specific technical skills, tools, certifications, and types of jobs handled..."
                className="w-full p-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                10. Short Introduction / Description *
              </label>
              <textarea
                required
                rows={3}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Introduce yourself and your work standards to customers..."
                className="w-full p-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>
          </div>

          {/* 11 & 12: Years + Charges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                11. Years of Experience *
              </label>
              <input
                type="number"
                min={0}
                max={70}
                required
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                12. Service Charges *
              </label>
              <input
                type="text"
                required
                value={serviceCharges}
                onChange={(e) => setServiceCharges(e.target.value)}
                placeholder="e.g., PKR 800 inspection / Custom quote per job"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>
          </div>

          {/* 13 & 14: Available Days & Hours */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                13. Available Working Days *
              </label>
              <div className="flex flex-wrap gap-2">
                {WORKING_DAYS.map((day) => {
                  const checked = availableDays.includes(day);
                  return (
                    <label
                      key={day}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-md text-xs font-medium cursor-pointer ${
                        checked
                          ? 'bg-[#0D274D] border-[#0D274D] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDay(day)}
                        className="sr-only"
                      />
                      <span>{day}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                14. Available Working Hours *
              </label>
              <input
                type="text"
                required
                value={availableHours}
                onChange={(e) => setAvailableHours(e.target.value)}
                placeholder="e.g., 9:00 AM - 6:00 PM"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 bg-[#0D274D] text-white text-sm font-semibold rounded-md hover:bg-[#091C38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Submitting Provider Application...'
              : 'Submit Provider Application'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered as a provider?{' '}
          <button
            type="button"
            onClick={() => navigate('/login/provider')}
            className="text-[#0D274D] font-medium hover:underline cursor-pointer"
          >
            Provider Login
          </button>
        </p>
      </div>
    </div>
  );
}

export function ProviderLoginPage() {
  const { loginWithEmail } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email) || !password) {
      setError('Enter a valid email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password, 'provider');
      navigate('/provider/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <img
            src={DASTAK_LOGO_PATH}
            alt="DASTAK Logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-[#0D274D]">
              Service Provider Login
            </h1>
            <p className="text-xs text-slate-500">
              Manage incoming requests, quotations & jobs
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800 space-y-2">
            <p>{error}</p>
            {error.includes('auth/operation-not-allowed') && (
              <p className="text-xs text-rose-700 border-t border-rose-200 pt-2">
                Project setup required: open Firebase Console for{' '}
                <span className="font-mono-tabular font-semibold">
                  ai-studio-applet-webapp-9f263
                </span>{' '}
                → Authentication → Sign-in method → enable{' '}
                <strong>Email/Password</strong>.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="prov-login-email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email Address
            </label>
            <input
              id="prov-login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="prov-login-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="text-xs text-[#0D274D] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <input
              id="prov-login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In as Provider'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 text-center text-sm text-slate-600 space-y-2">
          <p>
            Not registered yet?{' '}
            <button
              type="button"
              onClick={() => navigate('/register/provider')}
              className="text-[#0D274D] font-medium hover:underline cursor-pointer"
            >
              Apply as Provider
            </button>
          </p>
          <p>
            Need a home service?{' '}
            <button
              type="button"
              onClick={() => navigate('/login/customer')}
              className="text-[#B07D3C] font-medium hover:underline cursor-pointer"
            >
              Customer Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { sendResetPassword } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      await sendResetPassword(email);
      setSuccess(
        'If an account exists for this email address, a password reset link has been sent. Please check your inbox and spam folder.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <h1 className="font-display text-xl font-bold text-[#0D274D] mb-1">
          Reset Password
        </h1>
        <p className="text-sm text-slate-600 mb-5">
          Enter your registered email address to receive a Firebase password reset link.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-password-email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email Address
            </label>
            <input
              id="forgot-password-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Sending Link...' : 'Send Password Reset Email'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 flex justify-between text-xs text-slate-600">
          <button
            type="button"
            onClick={() => navigate('/login/customer')}
            className="text-[#0D274D] hover:underline cursor-pointer"
          >
            Back to Customer Login
          </button>
          <button
            type="button"
            onClick={() => navigate('/login/provider')}
            className="text-[#0D274D] hover:underline cursor-pointer"
          >
            Back to Provider Login
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminLoginPage() {
  const { loginWithEmail, loginAdminWithGoogle, sendAdminResetPassword } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleForgotPassword = async () => {
    setError('');
    setResetMessage('');
    if (!isValidEmail(email)) {
      setError('Pehle approved administrator email enter karein.');
      return;
    }
    setSubmitting(true);
    try {
      await sendAdminResetPassword(email);
      setResetMessage('Agar ye approved admin account hai, password reset link us email par bhej diya gaya hai. Inbox aur Spam folder check karein.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset email could not be sent.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email) || !password) {
      setError('Enter your authorized administrator email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password, 'admin');
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginAdminWithGoogle();
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google admin login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <img
            src={DASTAK_LOGO_PATH}
            alt="DASTAK Logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="font-display text-xl font-bold text-[#0D274D]">
              Administrator Portal
            </h1>
            <p className="text-xs text-slate-500">
              Restricted access · Authorized administrators only
            </p>
          </div>
        </div>

        <div className="mb-5 p-3 bg-slate-50 border border-slate-200 rounded-md flex items-start gap-2.5 text-xs text-slate-600">
          <ShieldAlert className="w-4 h-4 text-[#0D274D] shrink-0 mt-0.5" />
          <span>
            Public administrator registration is disabled. Only accounts explicitly
            authorized by the project owner can access the Admin Panel.
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting}
          className="w-full py-2.5 px-4 mb-5 border border-slate-300 bg-white text-slate-800 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Sign In with Google (Project Owner / Authorized Admin)
        </button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-white text-slate-500">
              Or sign in with authorized email
            </span>
          </div>
        </div>

        {resetMessage && (
          <div className="mb-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {resetMessage}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label
              htmlFor="admin-login-email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Administrator Email
            </label>
            <input
              id="admin-login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>
          <div>
            <label
              htmlFor="admin-login-password"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="admin-login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>
          <div className="text-right -mt-2">
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={submitting}
              className="text-xs text-[#0D274D] font-medium hover:underline disabled:opacity-60 cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Verifying Access...' : 'Sign In to Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
