import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Briefcase, MapPin, Search, Star } from 'lucide-react';
import { ProviderAvatar } from '../../components/ProviderAvatar';
import { useRouter } from '../../contexts/RouterContext';
import { useCategories } from '../../hooks/useCategories';
import { PAKISTAN_CITIES } from '../../lib/constants';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { ProviderDoc } from '../../types/dastak';

export function FindProvidersPage() {
  const { search, navigate } = useRouter();
  const { categories } = useCategories();

  const initialParams = useMemo(() => new URLSearchParams(search), [search]);

  const [cityFilter, setCityFilter] = useState(initialParams.get('city') || '');
  const [areaFilter, setAreaFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(
    initialParams.get('category') || ''
  );
  const [skillsFilter, setSkillsFilter] = useState('');
  const [minExperience, setMinExperience] = useState('');

  const [providers, setProviders] = useState<ProviderDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCityFilter(initialParams.get('city') || '');
    setCategoryFilter(initialParams.get('category') || '');
  }, [initialParams]);

  useEffect(() => {
    // Public search strictly queries APPROVED and ACTIVE providers (enforced by firestore.rules)
    const q = query(
      collection(db, 'providers'),
      where('verificationStatus', '==', 'APPROVED'),
      where('accountStatus', '==', 'ACTIVE')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ProviderDoc);
        setProviders(list);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'providers');
      }
    );

    return () => unsub();
  }, []);

  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      if (cityFilter && p.city.toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (
        areaFilter.trim() &&
        !p.serviceArea.toLowerCase().includes(areaFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        categoryFilter &&
        !p.categories.some((c) => c.toLowerCase() === categoryFilter.toLowerCase())
      ) {
        return false;
      }
      if (skillsFilter.trim()) {
        const q = skillsFilter.trim().toLowerCase();
        const matchSkill =
          p.skillsAndExperience.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q);
        if (!matchSkill) return false;
      }
      if (minExperience !== '') {
        const minExpNum = Number(minExperience);
        if (Number.isFinite(minExpNum) && p.yearsOfExperience < minExpNum) {
          return false;
        }
      }
      return true;
    });
  }, [providers, cityFilter, areaFilter, categoryFilter, skillsFilter, minExperience]);

  const resetFilters = () => {
    setCityFilter('');
    setAreaFilter('');
    setCategoryFilter('');
    setSkillsFilter('');
    setMinExperience('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#0D274D]">
          Find Verified Service Providers
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-1">
          Only administrator-approved and active service providers appear in public search
          results.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            >
              <option value="">All Cities</option>
              {PAKISTAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Area</label>
            <input
              type="text"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              placeholder="e.g. Farid Town, Gulberg"
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Service Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Skills / Keyword
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={skillsFilter}
                onChange={(e) => setSkillsFilter(e.target.value)}
                placeholder="UPS, leak, AC gas..."
                className="w-full h-10 pl-9 pr-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Min Experience (Years)
            </label>
            <select
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D274D]"
            >
              <option value="">Any Experience</option>
              <option value="1">1+ Years</option>
              <option value="3">3+ Years</option>
              <option value="5">5+ Years</option>
              <option value="10">10+ Years</option>
            </select>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">
            Showing {filteredProviders.length} approved provider
            {filteredProviders.length === 1 ? '' : 's'}
          </span>
          {(cityFilter || areaFilter || categoryFilter || skillsFilter || minExperience) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[#0D274D] font-medium hover:underline cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : filteredProviders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No Matching Approved Providers Found
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            {providers.length === 0
              ? 'No service providers have been approved yet. Once providers register and are approved by an administrator, they will appear here.'
              : 'Try broadening your city, area, category, or experience filters.'}
          </p>
          {(cityFilter || areaFilter || categoryFilter || skillsFilter || minExperience) && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-sm font-medium bg-[#0D274D] text-white rounded-md hover:bg-[#091C38] cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProviders.map((provider) => (
            <div
              key={provider.userId}
              className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-4">
                  <ProviderAvatar
                    profilePictureUrl={provider.profilePictureUrl}
                    fullName={provider.fullName}
                    className="w-16 h-16 rounded-md object-cover border border-slate-200 shrink-0"
                    iconClassName="w-7 h-7"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold text-slate-900 truncate">
                      {provider.fullName}
                    </h2>
                    <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">
                        {provider.city} · {provider.serviceArea}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 mt-1 tabular-nums flex items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-[#B07D3C] fill-[#B07D3C]" />
                        {provider.reviewsCount > 0
                          ? `${provider.averageRating.toFixed(1)} (${provider.reviewsCount})`
                          : 'No reviews yet'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{provider.completedJobsCount} jobs completed</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 text-xs text-slate-600">
                  {provider.categories.join(' · ')}
                </div>

                <p className="mt-3 text-sm text-slate-700 line-clamp-3 leading-relaxed">
                  {provider.shortDescription}
                </p>

                <div className="mt-3 text-xs text-slate-600 flex items-center gap-2 tabular-nums">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{provider.yearsOfExperience} yrs experience</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{provider.serviceCharges}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/providers/${provider.userId}`)}
                  className="flex-1 py-2 px-3 text-sm font-medium border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  View Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/customer/book?providerId=${provider.userId}`)}
                  className="flex-1 py-2 px-3 text-sm font-medium bg-[#0D274D] text-white rounded-md hover:bg-[#091C38] transition-colors cursor-pointer"
                >
                  Request Service
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
