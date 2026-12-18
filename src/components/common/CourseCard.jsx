import { Link } from 'react-router-dom';
import { Clock, Users } from 'lucide-react';
import { Badge } from './UI';

function CourseFallbackEmblem({ course }) {
  const slug = (course.slug || '').toLowerCase();
  const badge = (course.badgeText || '').toLowerCase();

  if (slug.includes('html') || badge === 'html5' || badge === 'html') {
    return (
      <svg className="h-11 w-11" viewBox="0 0 64 64" aria-hidden="true">
        <path fill="#E34F26" d="M10 6h44l-4 45-18 7-18-7L10 6z" />
        <path fill="#EF652A" d="M32 10v44l14.5-5.6L50 10H32z" />
        <path
          fill="#FFFFFF"
          d="M32 25h-9.2l-.6-6.5H32V12H15.2l1.6 19.5H32V25zm0 16.5l-.1.1-7.2-2-.5-5.1h-6.5l.9 10.2L32 48.4V41.5z"
        />
        <path
          fill="#EBEBEB"
          d="M32 25v6.5h8l-.8 8.1-7.2 2v6.8l13.3-3.7 1.8-19.7H32zm0-13v6.5h15.7l.6-6.5H32z"
        />
      </svg>
    );
  }

  if (slug.includes('javascript') || badge === 'js') {
    return (
      <div className="flex h-11 w-11 items-end justify-end rounded-md bg-[#F7DF1E] p-1.5">
        <span className="font-sans text-lg font-extrabold leading-none tracking-tight text-slate-900">
          JS
        </span>
      </div>
    );
  }

  if (slug.includes('sql') || slug.includes('mysql') || badge === 'sql') {
    return (
      <svg className="h-11 w-11" viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="32" cy="15" rx="19" ry="7" fill="#3B82F6" />
        <path
          fill="#2563EB"
          d="M13 15v11c0 3.9 8.5 7 19 7s19-3.1 19-7V15c0 3.9-8.5 7-19 7s-19-3.1-19-7z"
        />
        <path
          fill="#1D4ED8"
          d="M13 29v10c0 3.9 8.5 7 19 7s19-3.1 19-7V29c0 3.9-8.5 7-19 7s-19-3.1-19-7z"
        />
        <path
          fill="#2563EB"
          d="M13 42v9c0 3.9 8.5 7 19 7s19-3.1 19-7v-9c0 3.9-8.5 7-19 7s-19-3.1-19-7z"
        />
      </svg>
    );
  }

  if (slug.includes('react') || badge === 'react') {
    return (
      <svg className="h-11 w-11" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="4.8" fill="#38BDF8" />
        <ellipse cx="32" cy="32" rx="23" ry="9" stroke="#38BDF8" strokeWidth="2.6" />
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="9"
          stroke="#38BDF8"
          strokeWidth="2.6"
          transform="rotate(60 32 32)"
        />
        <ellipse
          cx="32"
          cy="32"
          rx="23"
          ry="9"
          stroke="#38BDF8"
          strokeWidth="2.6"
          transform="rotate(120 32 32)"
        />
      </svg>
    );
  }

  if (slug.includes('node') || badge === 'node') {
    return (
      <svg className="h-11 w-11" viewBox="0 0 64 64" aria-hidden="true">
        <polygon points="32,5 55,18.5 55,45.5 32,59 9,45.5 9,18.5" fill="#16A34A" />
        <text
          x="32"
          y="38"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="15"
          fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif"
        >
          Node
        </text>
      </svg>
    );
  }

  if (slug.includes('git') || badge === 'git') {
    return (
      <svg className="h-11 w-11" viewBox="0 0 64 64" aria-hidden="true">
        <rect
          x="14"
          y="14"
          width="36"
          height="36"
          rx="6"
          fill="#F05032"
          transform="rotate(45 32 32)"
        />
        <circle cx="32" cy="24" r="3.6" fill="#FFFFFF" />
        <circle cx="32" cy="41" r="3.6" fill="#FFFFFF" />
        <circle cx="42" cy="33" r="3.6" fill="#FFFFFF" />
        <path stroke="#FFFFFF" strokeWidth="3" d="M32 27v11M34 26l6 5" />
      </svg>
    );
  }

  return (
    <div
      className={`flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold ${
        course.badgeBg || 'bg-slate-900 text-white'
      }`}
    >
      {course.badgeText || 'DEV'}
    </div>
  );
}

export default function CourseCard({ course }) {
  const courseId = course.id ?? course.course_id;
  const thumbnail = course.thumbnailUrl || course.thumbnail_url;
  const enrolledCount = Number(course.studentsCount ?? course.enrollment_count ?? 0);

  return (
    <Link
      to={`/courses/${courseId}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
    >
      {/* Thumbnail / Clean Fallback Header */}
      <div className="relative h-36 w-full overflow-hidden border-b border-slate-100 bg-slate-50">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-50">
            <CourseFallbackEmblem course={course} />
          </div>
        )}

        {course.level && (
          <div className="absolute left-3 top-3">
            <Badge color="slate" className="bg-white/95 backdrop-blur-xs">
              {course.level}
            </Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex-1">
          {course.category && (
            <p className="text-[11px] font-medium text-slate-500">{course.category}</p>
          )}
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand-600">
            {course.title}
          </h3>
          {course.shortDesc && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
              {course.shortDesc}
            </p>
          )}
        </div>

        {/* Metadata Footer */}
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {course.duration || 'Self-paced'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {enrolledCount.toLocaleString()}
          </span>
        </div>
      </div>
    </Link>
  );
}