import React, { useState } from 'react';
import {
  CalendarCheck,
  FileText,
  LayoutDashboard,
  MailCheck,
  MessageSquare,
  PlusCircle,
  Search,
  Star,
  User,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';

export function CustomerLayout({ children }: { children: React.ReactNode }) {
  const {
    firebaseUser,
    authReady,
    activeRole,
    userDoc,
    customerDoc,
    logout,
    resendVerificationEmail,
  } = useAuth();
  const { path, navigate } = useRouter();
  const [resendMsg, setResendMsg] = useState('');

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || activeRole !== 'customer') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#0D274D]">
            Customer Portal Access Required
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            {firebaseUser
              ? `You are currently signed in as a ${activeRole || 'different user'}. Only Customer accounts can access the Customer Dashboard.`
              : 'Please sign in with your Customer account to access bookings, quotations, and messages.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {!firebaseUser ? (
              <button
                type="button"
                onClick={() => navigate('/login/customer')}
                className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
              >
                Customer Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    activeRole === 'admin'
                      ? '/admin/dashboard'
                      : activeRole === 'provider'
                        ? '/provider/dashboard'
                        : '/'
                  )
                }
                className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
              >
                Go to My Portal
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const accountStatus = userDoc?.status || customerDoc?.status;
  if (accountStatus === 'SUSPENDED' || accountStatus === 'DEACTIVATED') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-rose-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-rose-800">
            Account Deactivated
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Your customer account is currently {accountStatus.toLowerCase()}. Please
            contact DASTAK administration for assistance.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-5 px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'New Booking', to: '/customer/book', icon: PlusCircle },
    { label: 'My Bookings', to: '/customer/bookings', icon: CalendarCheck },
    { label: 'Quotations', to: '/customer/quotations', icon: FileText },
    { label: 'Messages', to: '/customer/messages', icon: MessageSquare },
    { label: 'Reviews', to: '/customer/reviews', icon: Star },
    { label: 'My Profile', to: '/customer/profile', icon: User },
    { label: 'Find Providers', to: '/providers', icon: Search },
  ];

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setResendMsg('Verification email sent. Check your inbox.');
    } catch {
      setResendMsg('Please wait a moment before requesting another verification email.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {!firebaseUser.emailVerified && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <MailCheck className="w-4 h-4 shrink-0" />
            <span>
              Your email address ({firebaseUser.email}) is not yet verified. Check your
              inbox for the verification link.
            </span>
          </div>
          <div className="flex items-center gap-3">
            {resendMsg && <span className="text-xs font-medium">{resendMsg}</span>}
            <button
              type="button"
              onClick={handleResend}
              className="px-3 py-1 bg-white border border-amber-300 rounded text-xs font-medium hover:bg-amber-100 cursor-pointer"
            >
              Resend Verification
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="pb-4 mb-3 border-b border-slate-200">
              <p className="text-xs font-medium text-[#B07D3C]">Customer Account</p>
              <p className="font-display text-base font-bold text-slate-900 truncate mt-0.5">
                {customerDoc?.fullName || firebaseUser.email}
              </p>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  path === item.to ||
                  (item.to === '/customer/bookings' &&
                    path.startsWith('/customer/bookings/'));
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => navigate(item.to)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0D274D] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
