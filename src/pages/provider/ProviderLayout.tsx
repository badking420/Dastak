import React from 'react';
import {
  Briefcase,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Star,
  User,
  UserCog,
} from 'lucide-react';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';

export function ProviderLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, authReady, activeRole, userDoc, providerDoc, logout } =
    useAuth();
  const { path, navigate } = useRouter();

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || activeRole !== 'provider') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#0D274D]">
            Service Provider Portal Access Required
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            {firebaseUser
              ? `You are currently signed in as a ${activeRole || 'different user'}. Only Service Provider accounts can access this portal.`
              : 'Please sign in with your Service Provider account to manage requests, quotations, and jobs.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {!firebaseUser ? (
              <button
                type="button"
                onClick={() => navigate('/login/provider')}
                className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
              >
                Provider Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    activeRole === 'admin'
                      ? '/admin/dashboard'
                      : activeRole === 'customer'
                        ? '/customer/dashboard'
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

  const accountStatus = userDoc?.status || providerDoc?.accountStatus;
  if (accountStatus === 'SUSPENDED' || accountStatus === 'DEACTIVATED') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-rose-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-rose-800">
            Provider Account Suspended
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Your service provider account is currently {accountStatus.toLowerCase()}.
            Please contact DASTAK administration for assistance.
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
    { label: 'Dashboard', to: '/provider/dashboard', icon: LayoutDashboard },
    { label: 'Incoming Requests', to: '/provider/requests', icon: Inbox },
    { label: 'My Jobs & History', to: '/provider/jobs', icon: Briefcase },
    { label: 'Messages', to: '/provider/messages', icon: MessageSquare },
    { label: 'Verification Status', to: '/provider/verification', icon: ShieldCheck },
    { label: 'Provider Profile', to: '/provider/profile', icon: User },
    { label: 'Edit Profile', to: '/provider/edit-profile', icon: UserCog },
    { label: 'Reviews Received', to: '/provider/reviews', icon: Star },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="pb-4 mb-3 border-b border-slate-200 space-y-2">
              <p className="text-xs font-medium text-[#B07D3C]">Service Provider</p>
              <p className="font-display text-base font-bold text-slate-900 truncate">
                {providerDoc?.fullName || firebaseUser.email}
              </p>
              {providerDoc && (
                <div>
                  <StatusIndicator status={providerDoc.verificationStatus} />
                </div>
              )}
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  path === item.to ||
                  (item.to === '/provider/jobs' &&
                    path.startsWith('/provider/bookings/'));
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

        <main className="lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
