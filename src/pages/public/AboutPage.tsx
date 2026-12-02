import { CheckCircle2, Lock, ShieldCheck, Wallet } from 'lucide-react';
import { useRouter } from '../../contexts/RouterContext';
import { DASTAK_LOGO_PATH } from '../../lib/constants';

export function AboutPage() {
  const { navigate } = useRouter();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="bg-white border border-slate-200 rounded-lg p-8 flex flex-col md:flex-row items-center gap-8">
        <img
          src={DASTAK_LOGO_PATH}
          alt="DASTAK Barani Institute Sahiwal Logo"
          referrerPolicy="no-referrer"
          className="w-40 h-40 object-contain shrink-0"
        />
        <div>
          <p className="text-sm font-medium text-[#B07D3C]">
            Barani Institute Sahiwal
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0D274D] mt-1">
            About DASTAK Home Service Management System
          </h1>
          <p className="text-base text-slate-600 mt-3 leading-relaxed">
            DASTAK is a full-stack home services marketplace developed in association with
            Barani Institute Sahiwal to connect homeowners across Pakistan with skilled,
            verified local tradespeople.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <ShieldCheck className="w-5 h-5 text-[#0D274D]" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Admin-Verified Service Providers
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every newly registered provider enters a Pending Verification queue.
            Administrators inspect their profile, skills, and CNIC securely before
            approving them for public search visibility. CNIC numbers are strictly
            protected and never exposed on public profiles or customer dashboards.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <CheckCircle2 className="w-5 h-5 text-[#0D274D]" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Custom PKR Quotations
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Home repair jobs vary in complexity. Customers describe their problem, upload
            optional job photos, and select a flexible duration (hours, days, or custom
            dates). Providers review the scope and submit a tailored PKR quotation before
            any booking is confirmed.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Lock className="w-5 h-5 text-[#0D274D]" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Contact Privacy Until Confirmation
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Customer and provider mobile numbers are isolated at the database rule level.
            Parties communicate through booking-linked in-app messaging while reviewing
            quotations, and phone/WhatsApp contact details unlock only after the customer
            accepts a quotation.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <Wallet className="w-5 h-5 text-[#0D274D]" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Direct Cash Settlement
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            In this version of DASTAK, no online payment gateway, card processing, or
            third-party mobile wallet checkout is used. The agreed PKR quotation amount is
            settled directly in cash between the customer and the provider.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Ready to find a trusted technician?
          </h3>
          <p className="text-sm text-slate-600">
            Search approved providers by city, area, service category, and experience.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/providers')}
          className="px-5 py-2.5 bg-[#0D274D] text-white text-sm font-medium rounded-md hover:bg-[#091C38] transition-colors cursor-pointer whitespace-nowrap"
        >
          Find Service Providers
        </button>
      </div>
    </div>
  );
}
