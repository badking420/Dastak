import { ArrowRight } from 'lucide-react';
import { CategoryIcon } from '../../components/CategoryIcon';
import { useRouter } from '../../contexts/RouterContext';
import { useCategories } from '../../hooks/useCategories';

export function ServicesPage() {
  const { navigate } = useRouter();
  const { categories, loading } = useCategories();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl font-bold text-[#0D274D]">
          Available Home Services
        </h1>
        <p className="text-base text-slate-600 mt-2">
          Browse active service categories managed by DASTAK administrators. Select any
          service to view approved professionals near you.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-44 bg-white border border-slate-200 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No Active Categories Available
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Administrators have not activated any service categories yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-md bg-[#0D274D]/5 text-[#0D274D] flex items-center justify-center mb-4">
                  <CategoryIcon iconName={cat.iconName} className="w-6 h-6" />
                </div>
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  {cat.name}
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {cat.description}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/providers?category=${encodeURIComponent(cat.name)}`)
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0D274D] hover:underline cursor-pointer"
                >
                  <span>Find Providers</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
