import { useRouter } from '../contexts/RouterContext';
import { DASTAK_LOGO_PATH } from '../lib/constants';

export function Footer() {
  const { navigate } = useRouter();

  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-3">
              <img
                src={DASTAK_LOGO_PATH}
                alt="DASTAK Barani Institute Sahiwal Logo"
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain"
              />
              <div>
                <p className="font-display text-lg font-bold text-[#0D274D]">DASTAK</p>
                <p className="text-xs font-medium text-[#B07D3C]">
                  Barani Institute Sahiwal
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              Home Service Management System connecting households across Pakistan with
              verified technicians through custom PKR quotations, transparent reviews, and
              direct cash settlement.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Marketplace</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Browse Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/providers')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Find Service Providers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  About DASTAK
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Portals</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/login/customer')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Customer Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/register/customer')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Customer Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/login/provider')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Provider Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/register/provider')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Provider Registration
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin/login')}
                  className="hover:text-[#0D274D] cursor-pointer"
                >
                  Admin Portal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} DASTAK Home Service Management System · Associated with Barani Institute Sahiwal.
          </p>
          <p>Cash Settlement Only · Verified Service Providers Across Pakistan</p>
        </div>
      </div>
    </footer>
  );
}
