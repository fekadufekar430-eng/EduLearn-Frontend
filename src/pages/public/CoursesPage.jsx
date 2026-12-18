import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, BookOpen } from 'lucide-react';
import { fetchCategories, fetchCourses } from '../../services/catalogApi';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { Button, EmptyState } from '../../components/common/UI';
import { CourseCardSkeleton } from '../../components/common/Skeleton';
import CourseCard from '../../components/common/CourseCard';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function CoursesPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get('q') || '';
  const urlCategoryId = searchParams.get('category_id') || '';
  const urlCategorySlug = searchParams.get('category') || '';
  const selectedLevel = searchParams.get('level') || 'All';

  const [searchInput, setSearchInput] = useState(urlQuery);
  const debouncedSearch = useDebounce(searchInput, 220);

  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Sync local search input when URL ?q= changes externally (e.g. from Navbar search)
  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  // Reflect debounced search input back to URL params
  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed === urlQuery) return;
    const next = new URLSearchParams(searchParams);
    if (trimmed) {
      next.set('q', trimmed);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, urlQuery, searchParams, setSearchParams]);

  // Load categories once
  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCategoriesLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Resolve both ?category_id=3 and ?category=web-development seamlessly
  const resolvedCategoryId = useMemo(() => {
    if (urlCategoryId) return urlCategoryId;
    if (!urlCategorySlug) return 'all';
    const match = categories.find(
      (cat) =>
        String(cat.slug || '').toLowerCase() === urlCategorySlug.toLowerCase() ||
        String(cat.id) === String(urlCategorySlug)
    );
    return match ? String(match.id) : 'all';
  }, [urlCategoryId, urlCategorySlug, categories]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (key === 'category_id') {
      next.delete('category');
    }
    if (!value || value === 'all' || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  useEffect(() => {
    // Wait until categories resolve if a category slug was supplied in the URL
    if (urlCategorySlug && !categoriesLoaded) return undefined;

    let active = true;
    setLoading(true);

    fetchCourses({
      q: debouncedSearch.trim(),
      category_id: resolvedCategoryId !== 'all' ? resolvedCategoryId : undefined,
      level: selectedLevel !== 'All' ? selectedLevel : undefined,
      limit: 50,
    })
      .then((res) => {
        if (!active) return;
        setCourses(res.items);
        setTotal(res.pagination.total);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(extractApiError(err, 'Failed to load courses.'));
        setCourses([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    debouncedSearch,
    resolvedCategoryId,
    selectedLevel,
    urlCategorySlug,
    categoriesLoaded,
    toast,
  ]);

  const hasFilters = Boolean(
    searchInput.trim() || resolvedCategoryId !== 'all' || selectedLevel !== 'All'
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Filter Controls */}
      <div className="space-y-4 border-b border-slate-200/80 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Course Catalog
            </h1>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {loading ? 'Loading catalog...' : `${total} published course${total === 1 ? '' : 's'}`}
            </p>
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset filters
            </Button>
          )}
        </div>

        <div className="grid gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by course title or topic..."
              aria-label="Search courses"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={resolvedCategoryId}
              onChange={(e) => updateFilter('category_id', e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-brand-600"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedLevel}
              onChange={(e) => updateFilter('level', e.target.value)}
              aria-label="Filter by difficulty level"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-brand-600"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All levels' : lvl}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="mt-6">
        {loading ? (
          <CourseCardSkeleton count={8} />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No matching courses"
            description="Try adjusting your search query, category, or difficulty filter."
            action={
              hasFilters && (
                <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                  Show all courses
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}