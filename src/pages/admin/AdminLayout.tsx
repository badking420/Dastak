import React from 'react';
import {
  Activity,
  Briefcase,
  CalendarCheck,
  FolderKanban,
  LayoutDashboard,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from '../../contexts/RouterContext';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, authReady, isAdmin, isOwner, activeRole, adminDoc } = useAuth();
  const { path, navigate } = useRouter();

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#0D274D]">
            Administrator Authorization Required
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            {firebaseUser
              ? `Your current account (${activeRole || 'user'}) is not authorized to access the DASTAK Admin Panel.`
              : 'Sign in with an authorized Administrator account to access the Admin Panel.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/admin/login')}
              className="px-4 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
            >
              Admin Login
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-md cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Provider Verification', to: '/admin/verification', icon: ShieldCheck },
    { label: 'Customer Management', to: '/admin/customers', icon: Users },
    { label: 'Provider Management', to: '/admin/providers', icon: Briefcase },
    { label: 'Category Management', to: '/admin/categories', icon: FolderKanban },
    { label: 'Booking Management', to: '/admin/bookings', icon: CalendarCheck },
    { label: 'Reviews Management', to: '/admin/reviews', icon: Star },
    { label: 'Admin Management', to: '/admin/admins', icon: UserCheck },
    { label: 'Activity Logs', to: '/admin/logs', icon: Activity },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="pb-4 mb-3 border-b border-slate-200">
              <p className="text-xs font-medium text-[#B07D3C]">
                {isOwner ? 'Project Owner' : 'Authorized Admin'}
              </p>
              <p className="font-display text-base font-bold text-slate-900 truncate mt-0.5">
                {adminDoc?.fullName || firebaseUser.email}
              </p>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  path === item.to ||
                  (item.to === '/admin/bookings' && path.startsWith('/admin/bookings/'));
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
