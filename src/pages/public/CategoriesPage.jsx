import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderTree, ArrowRight } from 'lucide-react';
import { fetchCategories } from '../../services/catalogApi';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button, EmptyState } from '../../components/common/UI';
import { SkeletonLine } from '../../components/common/Skeleton';

export default function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err) => {
        if (active) toast.error(extractApiError(err, 'Failed to load categories.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [toast]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Categories</h1>
          <p className="mt-1 text-xs text-slate-500">
            Select a learning track to filter the course catalog
          </p>
        </div>
        <Link to="/courses" className="text-xs font-medium text-brand-600 hover:underline">
          Browse all courses →
        </Link>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5"
              >
                <SkeletonLine className="h-9 w-9 rounded-lg" />
                <SkeletonLine className="h-4 w-1/2" />
                <SkeletonLine className="h-3 w-full" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No categories available"
            description="Categories published by administrators will appear here."
            action={
              <Link to="/courses">
                <Button size="sm">Browse Catalog</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/courses?category_id=${cat.id}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors group-hover:border-brand-600/30 group-hover:bg-blue-50/70 group-hover:text-brand-600">
                    <FolderTree className="h-4 w-4" />
                  </div>
                  <h2 className="mt-3.5 text-sm font-semibold text-slate-900 transition-colors group-hover:text-brand-600">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-slate-600 transition-colors group-hover:text-brand-600">
                  <span>View courses</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}