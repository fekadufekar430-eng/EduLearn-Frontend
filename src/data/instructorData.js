export const INSTRUCTOR_STATS = {
  activeCourses: 8,
  totalStudents: '2.5K',
  avgCompletion: '78%',
  quizPassRate: '85%',
  learningTime: '120h',
  satisfaction: '95%',
};

export const RECENT_ACTIVITIES = [
  {
    id: 1,
    type: 'quiz',
    title: 'New submission: JavaScript Quiz',
    meta: 'Abebe Kebede scored 92% • 10 mins ago',
  },
  {
    id: 2,
    type: 'enroll',
    title: 'Student enrolled in Python Course',
    meta: 'Selam Amare joined • 35 mins ago',
  },
  {
    id: 3,
    type: 'complete',
    title: 'Quiz completed: HTML Basics',
    meta: 'Yonas Alemu passed with 88% • 2 hours ago',
  },
  {
    id: 4,
    type: 'question',
    title: 'New short-answer awaiting grade',
    meta: 'Daniel Getachew in JS Fundamentals • 3 hours ago',
  },
];

export const INSTRUCTOR_COURSES = [
  {
    id: 1,
    title: 'JavaScript Essentials',
    category: 'Programming',
    level: 'Beginner',
    students: 1240,
    lessons: 24,
    status: 'Published',
    badgeText: 'JS',
    badgeBg: 'bg-amber-400 text-slate-900',
  },
  {
    id: 2,
    title: 'HTML & CSS Mastery',
    category: 'Web Development',
    level: 'Beginner',
    students: 980,
    lessons: 20,
    status: 'Published',
    badgeText: '5',
    badgeBg: 'bg-orange-500 text-white',
  },
  {
    id: 3,
    title: 'Python Programming',
    category: 'Programming',
    level: 'Intermediate',
    students: 630,
    lessons: 18,
    status: 'Pending Review',
    badgeText: 'PY',
    badgeBg: 'bg-blue-600 text-white',
  },
  {
    id: 4,
    title: 'Git & GitHub',
    category: 'DevOps',
    level: 'Beginner',
    students: 420,
    lessons: 12,
    status: 'Published',
    badgeText: 'git',
    badgeBg: 'bg-rose-600 text-white',
  },
  {
    id: 5,
    title: 'React Development',
    category: 'Frontend',
    level: 'Intermediate',
    students: 710,
    lessons: 16,
    status: 'Draft',
    badgeText: 'React',
    badgeBg: 'bg-sky-500 text-white',
  },
  {
    id: 6,
    title: 'Data Science Basics',
    category: 'Data Science',
    level: 'Advanced',
    students: 380,
    lessons: 14,
    status: 'Archived',
    badgeText: 'DS',
    badgeBg: 'bg-indigo-600 text-white',
  },
];

export const ENROLLED_STUDENTS_LIST = [
  {
    id: 1,
    name: 'Abebe Kebede',
    email: 'abebe@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Abebe',
    course: 'JavaScript Essentials',
    progress: 92,
    quizAvg: 95,
    lastActive: '2h ago',
    completedLessons: '22 / 24',
  },
  {
    id: 2,
    name: 'Selam Amare',
    email: 'selam@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=SelamA',
    course: 'HTML & CSS Mastery',
    progress: 78,
    quizAvg: 88,
    lastActive: '5h ago',
    completedLessons: '16 / 20',
  },
  {
    id: 3,
    name: 'Daniel Getachew',
    email: 'daniel.g@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=DanielG',
    course: 'Python Programming',
    progress: 65,
    quizAvg: 82,
    lastActive: '1d ago',
    completedLessons: '12 / 18',
  },
  {
    id: 4,
    name: 'Mekdes Tadesse',
    email: 'mekdes@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Mekdes',
    course: 'React Development',
    progress: 74,
    quizAvg: 86,
    lastActive: '1d ago',
    completedLessons: '12 / 16',
  },
  {
    id: 5,
    name: 'Yonas Alemu',
    email: 'yonas@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Yonas',
    course: 'Git & GitHub',
    progress: 90,
    quizAvg: 93,
    lastActive: '3d ago',
    completedLessons: '11 / 12',
  },
];

export const ENROLLMENT_TREND_DATA = [
  { month: 'Jul', enrollments: 1120 },
  { month: 'Aug', enrollments: 1450 },
  { month: 'Sep', enrollments: 1680 },
  { month: 'Oct', enrollments: 1920 },
  { month: 'Nov', enrollments: 2210 },
  { month: 'Dec', enrollments: 2540 },
];

export const COMPLETION_BREAKDOWN = [
  { name: 'Completed', value: 78, color: '#2563eb' },
  { name: 'In Progress', value: 15, color: '#f59e0b' },
  { name: 'Not Started', value: 7, color: '#94a3b8' },
];

export const QUIZ_PERFORMANCE_DATA = [
  { range: '60%', count: 18 },
  { range: '70%', count: 32 },
  { range: '80%', count: 54 },
  { range: '90%', count: 46 },
  { range: '100%', count: 29 },
];

export const TOP_PERFORMING_COURSES = [
  { title: 'JavaScript Essentials', share: 38, color: 'bg-brand-600' },
  { title: 'Python Programming', share: 32, color: 'bg-emerald-500' },
  { title: 'HTML & CSS Mastery', share: 30, color: 'bg-amber-500' },
];

export const INITIAL_COURSE_MODULES = [
  {
    id: 101,
    title: '1. Getting Started',
    description: 'Learn the basics of JavaScript syntax, browser console, and scripts.',
    lessons: [
      { id: 1001, title: 'What is JavaScript?', duration: '10 min', status: 'Published' },
      { id: 1002, title: 'Variables and Constants', duration: '15 min', status: 'Published' },
      { id: 1003, title: 'Data Types', duration: '12 min', status: 'Draft' },
    ],
  },
  {
    id: 102,
    title: '2. Variables & Data Types',
    description: 'Deep dive into strings, numbers, arrays, objects, and type coercion.',
    lessons: [
      { id: 1004, title: 'Working with Strings & Template Literals', duration: '14 min', status: 'Published' },
      { id: 1005, title: 'Arrays and Objects', duration: '18 min', status: 'Published' },
    ],
  },
  {
    id: 103,
    title: '3. Functions & Scope',
    description: 'Reusable functions, parameters, return values, and arrow functions.',
    lessons: [
      { id: 1006, title: 'Function Declarations vs Arrow Functions', duration: '16 min', status: 'Published' },
    ],
  },
];

export const INITIAL_EXERCISES_LIST = [
  {
    id: 'ex-js-101',
    title: 'Build a Sum Function & Display Result',
    lesson: 'What is JavaScript?',
    testCasesCount: 4,
    submissionsCount: 142,
    locked: true,
    status: 'Published',
  },
  {
    id: 'ex-js-102',
    title: 'Greet Learner Function',
    lesson: 'Variables and Constants',
    testCasesCount: 3,
    submissionsCount: 0,
    locked: false,
    status: 'Draft',
  },
];

export const INITIAL_PENDING_SHORT_ANSWERS = [
  {
    id: 901,
    studentName: 'Daniel Getachew',
    quizTitle: 'JavaScript Fundamentals Quiz',
    question: 'Briefly explain the difference between == and === in JavaScript.',
    answer: '== compares values after type coercion, while === checks both value and data type strictly.',
    maxPoints: 25,
    gradedScore: null,
  },
  {
    id: 902,
    studentName: 'Selam Amare',
    quizTitle: 'JavaScript Fundamentals Quiz',
    question: 'Briefly explain the difference between == and === in JavaScript.',
    answer: '=== is strict equality and does not convert types automatically.',
    maxPoints: 25,
    gradedScore: null,
  },
];

export const INITIAL_MATERIALS = [
  { id: 1, title: 'JavaScript ES6 Cheat Sheet.pdf', lesson: 'What is JavaScript?', size: '1.2 MB' },
  { id: 2, title: 'DOM Manipulation Starter Pack.zip', lesson: 'Arrays and Objects', size: '3.4 MB' },
];