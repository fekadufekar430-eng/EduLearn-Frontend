import api from './api';

export function formatLevel(level) {
  if (!level) return 'Beginner';
  return level.charAt(0).toUpperCase() + level.slice(1).toLowerCase();
}

export function formatMinutes(minutes) {
  const num = Number(minutes);
  if (!num || Number.isNaN(num)) return 'Self-paced';
  if (num < 60) return `${num} min`;
  const hrs = Math.floor(num / 60);
  const mins = num % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function deriveBadge(course) {
  const text = `${course.slug || ''} ${course.title || ''}`.toLowerCase();
  if (text.includes('html')) return { badgeText: 'HTML5', badgeBg: 'bg-orange-500 text-white' };
  if (text.includes('javascript') || text.includes('js')) {
    return { badgeText: 'JS', badgeBg: 'bg-amber-400 text-slate-900' };
  }
  if (text.includes('react')) return { badgeText: 'React', badgeBg: 'bg-sky-500 text-white' };
  if (text.includes('sql') || text.includes('mysql')) {
    return { badgeText: 'SQL', badgeBg: 'bg-blue-600 text-white' };
  }
  if (text.includes('node')) return { badgeText: 'Node', badgeBg: 'bg-emerald-600 text-white' };
  if (text.includes('git')) return { badgeText: 'Git', badgeBg: 'bg-red-500 text-white' };

  const initials = (course.title || 'DEV')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return { badgeText: initials || 'DEV', badgeBg: 'bg-brand-600 text-white' };
}

export function normalizeCourse(raw) {
  if (!raw) return null;

  const instructorFullName =
    raw.instructor_name ||
    `${raw.instructor_first_name || raw.first_name || ''} ${raw.instructor_last_name || raw.last_name || ''}`.trim() ||
    'EduLearn Instructor';

  const { badgeText, badgeBg } = deriveBadge(raw);

  return {
    id: raw.course_id,
    course_id: raw.course_id,
    slug: raw.slug || String(raw.course_id),
    title: raw.title || 'Untitled Course',
    shortDesc: raw.short_description || 'Interactive programming course on EduLearn.',
    description: raw.description || raw.short_description || 'No description provided yet.',
    level: formatLevel(raw.level),
    rawLevel: (raw.level || 'beginner').toLowerCase(),
    category: raw.category_name || 'General',
    categoryId: raw.category_id || null,
    languageCode: raw.language_code || 'en',
    thumbnailUrl: raw.thumbnail_url || null,
    duration: formatMinutes(raw.estimated_duration_minutes),
    estimatedDurationMinutes: raw.estimated_duration_minutes || null,
    studentsCount: Number(raw.enrollment_count || 0),
    status: raw.status || 'published',
    badgeText,
    badgeBg,
    instructor: {
      id: raw.instructor_id,
      name: instructorFullName,
      title: 'Course Instructor',
      avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(instructorFullName)}`,
    },
    objectives: Array.isArray(raw.objectives)
      ? raw.objectives.map((o) => (typeof o === 'string' ? o : o.objective_text))
      : [],
    modules: Array.isArray(raw.modules) ? raw.modules : [],
  };
}

export async function fetchCategories() {
  const res = await api.get('/categories');
  const rows = Array.isArray(res.data?.data) ? res.data.data : [];
  return rows.map((cat) => ({
    id: cat.category_id,
    category_id: cat.category_id,
    parentId: cat.parent_category_id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description || 'Explore structured lessons and hands-on coding exercises.',
    isActive: Boolean(cat.is_active),
  }));
}

export async function fetchCourses(params = {}) {
  const cleanParams = {};
  if (params.q && params.q.trim()) cleanParams.q = params.q.trim();
  if (params.category_id) cleanParams.category_id = params.category_id;
  if (params.level && params.level !== 'All') cleanParams.level = params.level.toLowerCase();
  if (params.limit) cleanParams.limit = params.limit;
  if (params.offset !== undefined) cleanParams.offset = params.offset;

  const res = await api.get('/courses', { params: cleanParams });
  const payload = res.data?.data || {};
  const items = Array.isArray(payload.items) ? payload.items.map(normalizeCourse) : [];

  return {
    items,
    pagination: payload.pagination || { limit: items.length, offset: 0, total: items.length },
  };
}

export async function fetchCourseWithCurriculum(courseId) {
  const courseRes = await api.get(`/courses/${courseId}`);
  const rawCourse = courseRes.data?.data;
  const course = normalizeCourse(rawCourse);

  const rawModules = Array.isArray(rawCourse?.modules) ? rawCourse.modules : [];
  const modulesWithLessons = await Promise.all(
    rawModules.map(async (mod) => {
      try {
        const lessonsRes = await api.get(`/modules/${mod.module_id}/lessons`);
        const rawLessons = Array.isArray(lessonsRes.data?.data) ? lessonsRes.data.data : [];
        return {
          id: mod.module_id,
          module_id: mod.module_id,
          title: mod.title,
          description: mod.description || '',
          position: mod.position,
          status: mod.status,
          lessons: rawLessons.map((lesson) => ({
            id: lesson.lesson_id,
            lesson_id: lesson.lesson_id,
            title: lesson.title,
            contentType: lesson.content_type || 'text',
            duration: formatMinutes(lesson.estimated_minutes),
            isPreview: Boolean(lesson.is_preview),
            position: lesson.position,
            status: lesson.status,
          })),
        };
      } catch {
        return {
          id: mod.module_id,
          module_id: mod.module_id,
          title: mod.title,
          description: mod.description || '',
          position: mod.position,
          status: mod.status,
          lessons: [],
        };
      }
    })
  );

  return {
    ...course,
    modules: modulesWithLessons,
  };
}