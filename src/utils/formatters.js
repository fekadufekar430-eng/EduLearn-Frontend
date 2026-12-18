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

export function formatDate(dateStr, fallback = '—') {
  if (!dateStr) return fallback;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr, fallback = '—') {
  if (!dateStr) return fallback;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeShort(dateStr) {
  if (!dateStr) return 'Recently';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'Recently';
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatUserName(user, fallback = 'User') {
  if (!user) return fallback;
  if (user.display_name) return user.display_name;
  if (user.learner_name) return user.learner_name;
  const full = `${user.first_name || ''} ${user.last_name || ''}`.trim();
  return full || user.email || fallback;
}

export function formatInstructorName(course) {
  if (!course) return 'Instructor';
  if (course.instructor_name) return course.instructor_name;
  const full = `${course.instructor_first_name || course.first_name || ''} ${
    course.instructor_last_name || course.last_name || ''
  }`.trim();
  return full || course.instructor_email || 'Instructor';
}

export function getAvatarUrl(userOrName) {
  if (userOrName && typeof userOrName === 'object') {
    if (userOrName.avatar_url) return userOrName.avatar_url;
    if (userOrName.avatar) return userOrName.avatar;
    const name = formatUserName(userOrName);
    return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
      name
    )}&backgroundColor=e2e8f0&textColor=0f172a`;
  }
  const seed = String(userOrName || 'User');
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
    seed
  )}&backgroundColor=e2e8f0&textColor=0f172a`;
}

export function formatActionLabel(action) {
  if (!action) return 'Activity';
  return String(action)
    .split('.')
    .map((part) => part.replace(/_/g, ' '))
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' · ');
}

export function formatEntityLabel(type, id) {
  const formatted = String(type || 'item')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return id ? `${formatted} #${id}` : formatted;
}