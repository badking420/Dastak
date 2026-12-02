import { lazy, Suspense } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './contexts/AuthContext';
import { RouterProvider, useRouter } from './contexts/RouterContext';
import { AboutPage } from './pages/public/AboutPage';
import {
  AdminLoginPage,
  CustomerLoginPage,
  CustomerRegisterPage,
  ForgotPasswordPage,
  ProviderLoginPage,
  ProviderRegisterPage,
} from './pages/public/AuthPages';
import { FindProvidersPage } from './pages/public/FindProvidersPage';
import { HomePage } from './pages/public/HomePage';
import { ProviderPublicProfilePage } from './pages/public/ProviderPublicProfilePage';
import { ServicesPage } from './pages/public/ServicesPage';

const AdminBookingsReviewsPage = lazy(() =>
  import('./pages/admin/AdminBookingsReviewsPage').then((m) => ({
    default: m.AdminBookingsReviewsPage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminLayout = lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminTeamLogsPage = lazy(() =>
  import('./pages/admin/AdminTeamLogsPage').then((m) => ({
    default: m.AdminTeamLogsPage,
  }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminVerificationPage = lazy(() =>
  import('./pages/admin/AdminVerificationPage').then((m) => ({
    default: m.AdminVerificationPage,
  }))
);

const CustomerBookingsPage = lazy(() =>
  import('./pages/customer/CustomerBookingsPage').then((m) => ({
    default: m.CustomerBookingsPage,
  }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/customer/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  }))
);
const CustomerLayout = lazy(() =>
  import('./pages/customer/CustomerLayout').then((m) => ({
    default: m.CustomerLayout,
  }))
);
const CustomerProfilePage = lazy(() =>
  import('./pages/customer/CustomerProfilePage').then((m) => ({
    default: m.CustomerProfilePage,
  }))
);
const NewBookingPage = lazy(() =>
  import('./pages/customer/NewBookingPage').then((m) => ({
    default: m.NewBookingPage,
  }))
);

const ProviderDashboardPage = lazy(() =>
  import('./pages/provider/ProviderDashboardPage').then((m) => ({
    default: m.ProviderDashboardPage,
  }))
);
const ProviderJobsPage = lazy(() =>
  import('./pages/provider/ProviderJobsPage').then((m) => ({
    default: m.ProviderJobsPage,
  }))
);
const ProviderLayout = lazy(() =>
  import('./pages/provider/ProviderLayout').then((m) => ({
    default: m.ProviderLayout,
  }))
);
const ProviderProfilePage = lazy(() =>
  import('./pages/provider/ProviderProfilePage').then((m) => ({
    default: m.ProviderProfilePage,
  }))
);
const ProviderVerificationPage = lazy(() =>
  import('./pages/provider/ProviderVerificationPage').then((m) => ({
    default: m.ProviderVerificationPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="h-56 bg-white border border-slate-200 rounded-lg animate-pulse" />
    </div>
  );
}

function AppRoutes() {
  const { path, navigate } = useRouter();

  // Dynamic routes
  if (path.startsWith('/providers/') && path.split('/').length === 3) {
    const providerId = path.split('/')[2];
    return <ProviderPublicProfilePage providerId={providerId} />;
  }

  if (path.startsWith('/customer/bookings/') && path.split('/').length === 4) {
    const bookingId = path.split('/')[3];
    return (
      <CustomerLayout>
        <CustomerBookingsPage mode="detail" bookingId={bookingId} />
      </CustomerLayout>
    );
  }

  if (path.startsWith('/provider/bookings/') && path.split('/').length === 4) {
    const bookingId = path.split('/')[3];
    return (
      <ProviderLayout>
        <ProviderJobsPage mode="detail" bookingId={bookingId} />
      </ProviderLayout>
    );
  }

  if (path.startsWith('/admin/bookings/') && path.split('/').length === 4) {
    const bookingId = path.split('/')[3];
    return (
      <AdminLayout>
        <AdminBookingsReviewsPage mode="booking-detail" bookingId={bookingId} />
      </AdminLayout>
    );
  }

  switch (path) {
    // Public Routes
    case '/':
      return <HomePage />;
    case '/about':
      return <AboutPage />;
    case '/services':
      return <ServicesPage />;
    case '/providers':
      return <FindProvidersPage />;
    case '/register/customer':
      return <CustomerRegisterPage />;
    case '/login/customer':
      return <CustomerLoginPage />;
    case '/register/provider':
      return <ProviderRegisterPage />;
    case '/login/provider':
      return <ProviderLoginPage />;
    case '/forgot-password':
      return <ForgotPasswordPage />;
    case '/admin/login':
      return <AdminLoginPage />;

    // Customer Routes
    case '/customer/dashboard':
      return (
        <CustomerLayout>
          <CustomerDashboardPage />
        </CustomerLayout>
      );
    case '/customer/profile':
      return (
        <CustomerLayout>
          <CustomerProfilePage />
        </CustomerLayout>
      );
    case '/customer/book':
      return (
        <CustomerLayout>
          <NewBookingPage />
        </CustomerLayout>
      );
    case '/customer/bookings':
      return (
        <CustomerLayout>
          <CustomerBookingsPage mode="bookings" />
        </CustomerLayout>
      );
    case '/customer/quotations':
      return (
        <CustomerLayout>
          <CustomerBookingsPage mode="quotations" />
        </CustomerLayout>
      );
    case '/customer/messages':
      return (
        <CustomerLayout>
          <CustomerBookingsPage mode="messages" />
        </CustomerLayout>
      );
    case '/customer/reviews':
      return (
        <CustomerLayout>
          <CustomerBookingsPage mode="reviews" />
        </CustomerLayout>
      );

    // Provider Routes
    case '/provider/dashboard':
      return (
        <ProviderLayout>
          <ProviderDashboardPage />
        </ProviderLayout>
      );
    case '/provider/profile':
      return (
        <ProviderLayout>
          <ProviderProfilePage editMode={false} />
        </ProviderLayout>
      );
    case '/provider/edit-profile':
      return (
        <ProviderLayout>
          <ProviderProfilePage editMode={true} />
        </ProviderLayout>
      );
    case '/provider/verification':
      return (
        <ProviderLayout>
          <ProviderVerificationPage />
        </ProviderLayout>
      );
    case '/provider/requests':
      return (
        <ProviderLayout>
          <ProviderJobsPage mode="requests" />
        </ProviderLayout>
      );
    case '/provider/jobs':
      return (
        <ProviderLayout>
          <ProviderJobsPage mode="jobs" />
        </ProviderLayout>
      );
    case '/provider/messages':
      return (
        <ProviderLayout>
          <ProviderJobsPage mode="messages" />
        </ProviderLayout>
      );
    case '/provider/reviews':
      return (
        <ProviderLayout>
          <ProviderJobsPage mode="reviews" />
        </ProviderLayout>
      );

    // Admin Routes
    case '/admin/dashboard':
      return (
        <AdminLayout>
          <AdminDashboardPage />
        </AdminLayout>
      );
    case '/admin/verification':
      return (
        <AdminLayout>
          <AdminVerificationPage />
        </AdminLayout>
      );
    case '/admin/customers':
      return (
        <AdminLayout>
          <AdminUsersPage mode="customers" />
        </AdminLayout>
      );
    case '/admin/providers':
      return (
        <AdminLayout>
          <AdminUsersPage mode="providers" />
        </AdminLayout>
      );
    case '/admin/categories':
      return (
        <AdminLayout>
          <AdminCategoriesPage />
        </AdminLayout>
      );
    case '/admin/bookings':
      return (
        <AdminLayout>
          <AdminBookingsReviewsPage mode="bookings" />
        </AdminLayout>
      );
    case '/admin/reviews':
      return (
        <AdminLayout>
          <AdminBookingsReviewsPage mode="reviews" />
        </AdminLayout>
      );
    case '/admin/admins':
      return (
        <AdminLayout>
          <AdminTeamLogsPage mode="admins" />
        </AdminLayout>
      );
    case '/admin/logs':
      return (
        <AdminLayout>
          <AdminTeamLogsPage mode="logs" />
        </AdminLayout>
      );

    default:
      return (
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <div className="bg-white border border-slate-200 rounded-lg p-8">
            <h1 className="font-display text-2xl font-bold text-[#0D274D]">
              Page Not Found
            </h1>
            <p className="text-sm text-slate-600 mt-2">
              The requested DASTAK page does not exist.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-5 px-5 py-2 bg-[#0D274D] text-white text-sm font-medium rounded-md cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RouterProvider>
          <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
            <Navbar />
            <div className="flex-1">
              <Suspense fallback={<RouteLoadingFallback />}>
                <AppRoutes />
              </Suspense>
            </div>
            <Footer />
          </div>
        </RouterProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
