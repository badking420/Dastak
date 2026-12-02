import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from '../contexts/RouterContext';
import { DASTAK_LOGO_PATH } from '../lib/constants';

export function Navbar() {
  const { path, navigate } = useRouter();
  const { firebaseUser, activeRole, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref =
    activeRole === 'admin'
      ? '/admin/dashboard'
      : activeRole === 'provider'
        ? '/provider/dashboard'
        : '/customer/dashboard';

  const handleNav = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = (target: string) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors cursor-pointer pb-0.5 ${
      path === target
        ? 'text-[#0D274D] border-b-2 border-[#B07D3C]'
        : 'text-slate-600 hover:text-[#0D274D]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Title + Provided Logo */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D274D] rounded"
        >
          <img
            src={DASTAK_LOGO_PATH}
            alt="DASTAK Logo"
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain shrink-0"
          />
          <span className="font-display text-xl font-bold tracking-tight text-[#0D274D] whitespace-nowrap">
            DASTAK
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          <button type="button" onClick={() => handleNav('/')} className={navLinkClass('/')}>
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('/services')}
            className={navLinkClass('/services')}
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => handleNav('/providers')}
            className={navLinkClass('/providers')}
          >
            Find Providers
          </button>
          <button
            type="button"
            onClick={() => handleNav('/about')}
            className={navLinkClass('/about')}
          >
            About
          </button>
          {!firebaseUser && (
            <button
              type="button"
              onClick={() => handleNav('/register/provider')}
              className={navLinkClass('/register/provider')}
            >
              Join as Provider
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action (or Account Action when signed in) */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {firebaseUser && activeRole ? (
            <>
              <button
                type="button"
                onClick={() => handleNav(dashboardHref)}
                className="px-4 py-2 text-sm font-medium bg-[#0D274D] text-white rounded-md hover:bg-[#091C38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm font-medium text-slate-600 hover:text-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/login/customer')}
              className="px-4 py-2 text-sm font-medium bg-[#0D274D] text-white rounded-md hover:bg-[#091C38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="text-left py-2 px-3 rounded text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('/services')}
              className="text-left py-2 px-3 rounded text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleNav('/providers')}
              className="text-left py-2 px-3 rounded text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Find Service Providers
            </button>
            <button
              type="button"
              onClick={() => handleNav('/about')}
              className="text-left py-2 px-3 rounded text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              About DASTAK
            </button>
            {!firebaseUser && (
              <button
                type="button"
                onClick={() => handleNav('/register/provider')}
                className="text-left py-2 px-3 rounded text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Join as Provider
              </button>
            )}
          </div>
          <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
            {firebaseUser && activeRole ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav(dashboardHref)}
                  className="w-full py-2.5 px-4 text-sm font-medium bg-[#0D274D] text-white rounded-md"
                >
                  Open Dashboard
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 text-sm font-medium border border-slate-300 text-slate-700 rounded-md"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('/login/customer')}
                  className="w-full py-2.5 px-4 text-sm font-medium bg-[#0D274D] text-white rounded-md"
                >
                  Customer Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/login/provider')}
                  className="w-full py-2.5 px-4 text-sm font-medium border border-slate-300 text-slate-700 rounded-md"
                >
                  Provider Login
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
