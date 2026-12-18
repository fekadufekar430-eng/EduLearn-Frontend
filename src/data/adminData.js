export const ADMIN_STATS = {
  totalStudents: '8.5K',
  totalInstructors: '320',
  totalCourses: '750',
  totalLessons: '1.2K',
  activeLearners: '2.1K',
  certificatesIssued: '950',
  platformUptime: '99.6%',
};

export const SYSTEM_ACTIVITY_DATA = [
  { day: 'Mon', active: 1420 },
  { day: 'Tue', active: 1680 },
  { day: 'Wed', active: 1590 },
  { day: 'Thu', active: 1840 },
  { day: 'Fri', active: 1760 },
  { day: 'Sat', active: 2010 },
  { day: 'Sun', active: 2140 },
];

export const RECENT_ALERTS = [
  {
    id: 1,
    level: 'high',
    message: 'New report: Inappropriate content flagged in Python Course',
    time: '2m ago',
  },
  {
    id: 2,
    level: 'medium',
    message: 'Course "Data Science Basics" is awaiting administrator approval',
    time: '18m ago',
  },
  {
    id: 3,
    level: 'info',
    message: '3 new student reviews pending moderation',
    time: '45m ago',
  },
];

export const INITIAL_ADMIN_USERS = [
  {
    id: 1,
    name: 'Fikadu Fikre',
    email: 'fikadu@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Fikadu',
    role: 'student',
    status: 'Active',
    joinDate: 'Nov 20, 2026',
  },
  {
    id: 2,
    name: 'Selam Alemu',
    email: 'selam@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Selam',
    role: 'instructor',
    status: 'Active',
    joinDate: 'Nov 18, 2026',
  },
  {
    id: 3,
    name: 'Daniel Bekele',
    email: 'daniel@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Daniel',
    role: 'instructor',
    status: 'Active',
    joinDate: 'Nov 17, 2026',
  },
  {
    id: 4,
    name: 'Meseret Tech',
    email: 'meseret@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Meseret',
    role: 'instructor',
    status: 'Suspended',
    joinDate: 'Nov 15, 2026',
  },
  {
    id: 5,
    name: 'Abebe Kebede',
    email: 'abebe@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Abebe',
    role: 'admin',
    status: 'Active',
    joinDate: 'Nov 14, 2026',
  },
  {
    id: 6,
    name: 'Tigist Abate',
    email: 'tigist@example.com',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Tigist',
    role: 'student',
    status: 'Active',
    joinDate: 'Nov 12, 2026',
  },
];

export const INITIAL_ADMIN_REVIEWS = [
  {
    id: 1,
    course: 'JavaScript Essentials',
    reviewer: 'Tigist Abate',
    rating: 5,
    comment: 'Excellent course! The live sandbox editor made learning DOM events effortless.',
    date: 'Nov 27, 2026',
    status: 'Pending',
  },
  {
    id: 2,
    course: 'Python Programming',
    reviewer: 'Dawit Alemu',
    rating: 4,
    comment: 'Good content overall, would love a few more coding exercises in Module 3.',
    date: 'Nov 26, 2026',
    status: 'Pending',
  },
  {
    id: 3,
    course: 'HTML & CSS Mastery',
    reviewer: 'Hana Molla',
    rating: 5,
    comment: 'Clear and easy to follow from start to finish.',
    date: 'Nov 25, 2026',
    status: 'Pending',
  },
  {
    id: 4,
    course: 'React Development',
    reviewer: 'Abebe Kebede',
    rating: 5,
    comment: 'Practical hooks examples and great quiz questions.',
    date: 'Nov 21, 2026',
    status: 'Approved',
  },
  {
    id: 5,
    course: 'Git & GitHub',
    reviewer: 'Anonymous User',
    rating: 1,
    comment: 'Spam promotional link removed during moderation.',
    date: 'Nov 19, 2026',
    status: 'Hidden',
  },
];

export const INITIAL_ADMIN_REPORTS = [
  {
    id: '#R001',
    target: 'JavaScript Essentials',
    reason: 'Inappropriate content in comment',
    reporter: 'Alice K.',
    severity: 'High',
    status: 'Open',
    date: 'Nov 29, 2026',
    details: 'User reported offensive language posted in a lesson review.',
  },
  {
    id: '#R002',
    target: 'Python Course',
    reason: 'Spam comment',
    reporter: 'Elias T.',
    severity: 'Medium',
    status: 'Under Review',
    date: 'Nov 28, 2026',
    details: 'Repeated external promotional links found under Module 2 discussion.',
  },
  {
    id: '#R003',
    target: 'User: Bekele',
    reason: 'Harassment',
    reporter: 'Sara M.',
    severity: 'High',
    status: 'Open',
    date: 'Nov 27, 2026',
    details: 'Repeated hostile replies directed at other students.',
  },
  {
    id: '#R004',
    target: 'Data Science Basics',
    reason: 'Outdated info',
    reporter: 'Daniel K.',
    severity: 'Low',
    status: 'Resolved',
    date: 'Nov 25, 2026',
    details: 'Deprecated library syntax updated by instructor.',
  },
  {
    id: '#R005',
    target: 'CSS Course',
    reason: 'Broken link',
    reporter: 'Hana G.',
    severity: 'Low',
    status: 'Resolved',
    date: 'Nov 24, 2026',
    details: 'Downloadable Flexbox cheat sheet link fixed.',
  },
];

export const INITIAL_ADMIN_COURSES = [
  {
    id: 1,
    title: 'JavaScript Essentials',
    instructor: 'Fikadu Fikre',
    category: 'Web Development',
    difficulty: 'Beginner',
    enrolled: 2540,
    status: 'Published',
    modules: [
      {
        id: 101,
        title: '1. Getting Started with JavaScript',
        lessons: [
          { id: 1001, title: 'What is JavaScript & How It Runs', duration: '10 min' },
          { id: 1002, title: 'Variables: let, const, and Data Types', duration: '15 min' },
        ],
      },
      {
        id: 102,
        title: '2. Functions & DOM Manipulation',
        lessons: [{ id: 1004, title: 'Functions and Arrow Syntax', duration: '18 min' }],
      },
    ],
    exercises: [
      { id: 'ex-js-101', title: 'Build a Sum Function & Display Result', testCases: 4 },
      { id: 'ex-js-102', title: 'Greet Learner Function', testCases: 3 },
    ],
    quizzes: [{ id: 'quiz-js-1', title: 'JavaScript Fundamentals Exam', questions: 4, passScore: 70 }],
  },
  {
    id: 2,
    title: 'Python Programming',
    instructor: 'Selam Alemu',
    category: 'Programming Languages',
    difficulty: 'Intermediate',
    enrolled: 1820,
    status: 'Published',
    modules: [
      {
        id: 201,
        title: '1. Python Syntax & Collections',
        lessons: [{ id: 2001, title: 'Lists, Tuples, and Dictionaries', duration: '16 min' }],
      },
    ],
    exercises: [{ id: 'ex-js-101', title: 'List Comprehension Practice', testCases: 3 }],
    quizzes: [{ id: 'quiz-js-1', title: 'Python Midterm Quiz', questions: 10, passScore: 75 }],
  },
  {
    id: 3,
    title: 'Data Science Basics',
    instructor: 'Meseret Tech',
    category: 'Data Science',
    difficulty: 'Intermediate',
    enrolled: 1210,
    status: 'Pending Review',
    modules: [
      {
        id: 301,
        title: '1. Intro to Data Analysis',
        lessons: [{ id: 3001, title: 'Cleaning & Exploring Datasets', duration: '20 min' }],
      },
    ],
    exercises: [],
    quizzes: [{ id: 'quiz-html-1', title: 'Data Literacy Check', questions: 8, passScore: 70 }],
  },
  {
    id: 4,
    title: 'Git & GitHub',
    instructor: 'Daniel Bekele',
    category: 'DevOps',
    difficulty: 'Beginner',
    enrolled: 950,
    status: 'Published',
    modules: [
      {
        id: 401,
        title: '1. Branching & Pull Requests',
        lessons: [{ id: 5001, title: 'Init, Stage, Commit & Merge', duration: '12 min' }],
      },
    ],
    exercises: [],
    quizzes: [],
  },
  {
    id: 5,
    title: 'HTML & CSS Mastery',
    instructor: 'Abebe Kebede',
    category: 'Web Development',
    difficulty: 'Beginner',
    enrolled: 1740,
    status: 'Draft',
    modules: [
      {
        id: 501,
        title: '1. Semantic HTML5 Foundations',
        lessons: [{ id: 2001, title: 'HTML Document Structure & Tags', duration: '12 min' }],
      },
    ],
    exercises: [{ id: 'ex-html-201', title: 'Create a Styled Profile Card', testCases: 3 }],
    quizzes: [{ id: 'quiz-html-1', title: 'HTML5 & CSS3 Basics Quiz', questions: 2, passScore: 70 }],
  },
];

export const INITIAL_ADMIN_CATEGORIES = [
  { id: 1, name: 'Web Development', count: 245, color: 'bg-amber-100 text-amber-600' },
  { id: 2, name: 'Programming Languages', count: 220, color: 'bg-emerald-100 text-emerald-600' },
  { id: 3, name: 'Data Science', count: 180, color: 'bg-sky-100 text-sky-600' },
  { id: 4, name: 'Databases', count: 120, color: 'bg-indigo-100 text-indigo-600' },
  { id: 5, name: 'DevOps / Git', count: 110, color: 'bg-blue-100 text-brand-600' },
  { id: 6, name: 'Mobile Development', count: 90, color: 'bg-purple-100 text-purple-600' },
  { id: 7, name: 'Other', count: 75, color: 'bg-slate-100 text-slate-600' },
];

export const INITIAL_ADMIN_CERTIFICATES = [
  {
    id: 1,
    code: 'CERT-20261125-001',
    learnerName: 'Fikadu Fikre',
    courseTitle: 'JavaScript Essentials',
    issueDate: 'Nov 27, 2026',
    status: 'Valid',
  },
  {
    id: 2,
    code: 'CERT-20261120-002',
    learnerName: 'Selam Alemu',
    courseTitle: 'Python Programming',
    issueDate: 'Nov 25, 2026',
    status: 'Valid',
  },
  {
    id: 3,
    code: 'CERT-20261124-003',
    learnerName: 'Daniel Bekele',
    courseTitle: 'HTML & CSS Mastery',
    issueDate: 'Nov 24, 2026',
    status: 'Revoked',
  },
];

export const ADMIN_AUDIT_LOGS = [
  { id: 1, actor: 'Admin User', action: 'Promoted Selam Alemu to Instructor', time: 'Today, 10:14 AM' },
  { id: 2, actor: 'Admin User', action: 'Revoked certificate CERT-20261124-003', time: 'Yesterday, 4:30 PM' },
  { id: 3, actor: 'Admin User', action: 'Approved course JavaScript Essentials', time: 'Nov 27, 2026' },
];