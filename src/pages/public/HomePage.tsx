import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, MessageSquare, Search, ShieldCheck } from 'lucide-react';
import { CategoryIcon } from '../../components/CategoryIcon';
import { useRouter } from '../../contexts/RouterContext';
import { useCategories } from '../../hooks/useCategories';
import { DASTAK_LOGO_PATH, PAKISTAN_CITIES } from '../../lib/constants';

export function HomePage() {
  const { navigate } = useRouter();
  const { categories, loading } = useCategories();
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCity) params.set('city', selectedCity);
    if (selectedCategory) params.set('category', selectedCategory);
    const qs = params.toString();
    navigate(qs ? `/providers?${qs}` : '/providers');
  };

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-sm font-medium text-[#B07D3C]">
                Barani Institute Sahiwal · Home Service Management System
              </p>
              <h1
                className="font-display font-bold text-[#0D274D] tracking-tight leading-tight text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.25rem)' }}
              >
                Verified Home Service Professionals Across Pakistan
              </h1>
              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                DASTAK connects households with admin-verified plumbers, electricians,
                carpenters, cleaners, painters, and AC technicians. Submit your job
                details, compare custom PKR quotations, message directly, and settle in
                cash upon completion.
              </p>

              {/* Quick Provider Search Bar */}
              <form
                onSubmit={handleQuickSearch}
                className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-12 gap-3"
              >
                <div className="sm:col-span-4">
                  <label htmlFor="hero-city" className="sr-only">
                    City
                  </label>
                  <select
                    id="hero-city"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full h-11 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
                  >
                    <option value="">All Cities in Pakistan</option>
                    {PAKISTAN_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <label htmlFor="hero-category" className="sr-only">
                    Service Category
                  </label>
                  <select
                    id="hero-category"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full h-11 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
                  >
                    <option value="">All Service Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full h-11 px-4 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Search className="w-4 h-4 shrink-0" />
                    <span>Find Providers</span>
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/register/customer')}
                  className="px-5 py-2.5 text-sm font-medium bg-[#B07D3C] text-white rounded-md hover:bg-[#96672C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Create Customer Account
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/register/provider')}
                  className="px-5 py-2.5 text-sm font-medium border border-slate-300 bg-white text-slate-800 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Register as Service Provider
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-8 max-w-md w-full text-center">
                <img
                  src={DASTAK_LOGO_PATH}
                  alt="DASTAK Barani Institute Sahiwal Official Logo"
                  referrerPolicy="no-referrer"
                  className="w-56 h-56 mx-auto object-contain mb-5"
                />
                <h2 className="font-display text-lg font-bold text-[#0D274D]">
                  DASTAK Marketplace
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  An initiative associated with Barani Institute Sahiwal for reliable,
                  transparent household services across Pakistan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Safeguards Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0D274D] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                CNIC & Admin Verification
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Every provider application is reviewed by an administrator before their
                profile becomes visible to customers.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#0D274D] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Protected Contact Privacy
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Phone and WhatsApp numbers remain hidden until a customer accepts a custom
                PKR quotation and confirms the booking.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-[#0D274D] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Custom PKR Quotations & Chat
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Discuss job scope directly inside the booking conversation before agreeing
                on price, timeline, and cash payment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Service Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Home Service Categories
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Select a category to view verified professionals available in your city.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0D274D] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>View All Services</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-36 bg-white border border-slate-200 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  navigate(`/providers?category=${encodeURIComponent(cat.name)}`)
                }
                className="text-left bg-white border border-slate-200 rounded-lg p-6 hover:border-[#0D274D] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-md bg-[#0D274D]/5 text-[#0D274D] flex items-center justify-center mb-4">
                    <CategoryIcon iconName={cat.iconName} className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#0D274D]">
                  Browse Providers <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* How DASTAK Works */}
      <section className="bg-white border-t border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              How Booking & Quotations Work
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Every job is priced fairly through custom quotations rather than rigid fixed
              rates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01. Submit Request',
                desc: 'Choose an approved provider, describe the issue, attach optional job pictures, and select your preferred duration.',
              },
              {
                step: '02. Receive Quotation',
                desc: 'The provider reviews your work scope and sends a custom PKR quotation with an estimated completion time.',
              },
              {
                step: '03. Confirm & Connect',
                desc: 'Accept the quotation to confirm the booking. Phone and WhatsApp numbers unlock only after confirmation.',
              },
              {
                step: '04. Cash Payment & Review',
                desc: 'Pay directly in cash once work is completed, then leave an honest 1 to 5 star review for future customers.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-5"
              >
                <h3 className="font-display text-base font-semibold text-[#0D274D]">
                  {item.step}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner for Providers and Customers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-[#0D274D] text-white rounded-xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold">
              Skilled Technician or Homeowner in Pakistan?
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-2 leading-relaxed">
              Join DASTAK to manage service requests, send custom PKR quotations, and build
              a verified reputation backed by genuine customer reviews.
            </p>
            <div className="flex flex-wrap gap-4 mt-4 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4A359]" /> Free Account Creation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4A359]" /> Direct Cash Settlement
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4A359]" /> Real-Time In-App Chat
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/providers')}
              className="px-5 py-2.5 bg-white text-[#0D274D] text-sm font-semibold rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Browse Providers
            </button>
            <button
              type="button"
              onClick={() => navigate('/register/provider')}
              className="px-5 py-2.5 bg-[#B07D3C] text-white text-sm font-semibold rounded-md hover:bg-[#96672C] transition-colors cursor-pointer whitespace-nowrap"
            >
              Apply as Provider
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
