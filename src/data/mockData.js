export const CATEGORIES = [
  { id: 1, name: 'Web Development', slug: 'web-development', count: 24, icon: '🌐' },
  { id: 2, name: 'Programming Languages', slug: 'programming', count: 18, icon: '💻' },
  { id: 3, name: 'Frontend Frameworks', slug: 'frontend', count: 14, icon: '⚛️' },
  { id: 4, name: 'Backend & APIs', slug: 'backend', count: 12, icon: '⚙️' },
  { id: 5, name: 'Databases & SQL', slug: 'databases', count: 10, icon: '🗄️' },
  { id: 6, name: 'DevOps & Git', slug: 'devops', count: 8, icon: '🚀' },
];

export const COURSES = [
  {
    id: 1,
    slug: 'javascript-essentials',
    title: 'JavaScript Essentials',
    shortDesc: 'Master modern JavaScript from variables and DOM manipulation to async programming.',
    description:
      'Build a rock-solid foundation in JavaScript. You will write and run real code directly in the browser, solve interactive coding exercises, and build dynamic web features.',
    category: 'Programming Languages',
    categorySlug: 'programming',
    level: 'Beginner',
    duration: '12 Hours',
    studentsCount: 2540,
    rating: 4.9,
    reviewsCount: 312,
    instructor: {
      name: 'Fikadu Fikre',
      title: 'Senior Full-Stack Instructor',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Instructor',
    },
    badgeText: 'JS',
    badgeBg: 'bg-amber-400 text-slate-900',
    objectives: [
      'Understand variables, data types, operators, and control flow',
      'Write clean functions, arrays, objects, and ES6+ syntax',
      'Manipulate the DOM and handle interactive browser events',
      'Debug code and solve practical coding challenges',
    ],
    modules: [
      {
        id: 101,
        title: '1. Getting Started with JavaScript',
        lessons: [
          { id: 1001, title: 'What is JavaScript & How It Runs', duration: '10 min', isPreview: true },
          { id: 1002, title: 'Variables: let, const, and Data Types', duration: '15 min', isPreview: true },
          { id: 1003, title: 'Operators and Expressions', duration: '12 min', isPreview: false },
        ],
      },
      {
        id: 102,
        title: '2. Functions & DOM Manipulation',
        lessons: [
          { id: 1004, title: 'Functions and Arrow Syntax', duration: '18 min', isPreview: false },
          { id: 1005, title: 'Selecting & Updating HTML Elements', duration: '20 min', isPreview: false },
        ],
      },
    ],
    reviews: [
      { id: 1, user: 'Tigist Abate', rating: 5, date: 'Nov 27, 2026', comment: 'Excellent course! The built-in code editor made everything click immediately.' },
      { id: 2, user: 'Dawit Alemu', rating: 5, date: 'Nov 22, 2026', comment: 'Clear explanations and practical exercises after every lesson.' },
    ],
  },
  {
    id: 2,
    slug: 'html-css-mastery',
    title: 'HTML5 & CSS3 Mastery',
    shortDesc: 'Design responsive, accessible, modern web interfaces using Flexbox, Grid, and semantic HTML.',
    description:
      'Learn how to structure semantic web pages with HTML5 and style them beautifully with modern CSS3 layouts, animations, and responsive design principles.',
    category: 'Web Development',
    categorySlug: 'web-development',
    level: 'Beginner',
    duration: '10 Hours',
    studentsCount: 1980,
    rating: 4.8,
    reviewsCount: 245,
    instructor: {
      name: 'Selam Alemu',
      title: 'UI/UX & Frontend Engineer',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Selam',
    },
    badgeText: 'HTML5',
    badgeBg: 'bg-orange-500 text-white',
    objectives: [
      'Write clean, accessible semantic HTML5 documents',
      'Master CSS Box Model, Flexbox, and CSS Grid layouts',
      'Build mobile-first responsive pages for any screen size',
      'Style interactive forms, cards, and navigation bars',
    ],
    modules: [
      {
        id: 201,
        title: '1. Semantic HTML Foundations',
        lessons: [
          { id: 2001, title: 'HTML Document Structure & Tags', duration: '12 min', isPreview: true },
          { id: 2002, title: 'Forms, Inputs, and Validation', duration: '16 min', isPreview: false },
        ],
      },
      {
        id: 202,
        title: '2. Modern CSS Layouts',
        lessons: [
          { id: 2003, title: 'Flexbox Complete Guide', duration: '22 min', isPreview: true },
          { id: 2004, title: 'Responsive Design with Media Queries', duration: '18 min', isPreview: false },
        ],
      },
    ],
    reviews: [
      { id: 3, user: 'Hana Molla', rating: 5, date: 'Nov 25, 2026', comment: 'Clear and very easy to follow. Loved the Flexbox exercises.' },
    ],
  },
  {
    id: 3,
    slug: 'react-modern-apps',
    title: 'React.js Development',
    shortDesc: 'Build fast component-based web applications with React Hooks, Router, and REST APIs.',
    description:
      'Go from components and props to hooks, state management, routing, and connecting your React apps to real Node.js backends.',
    category: 'Frontend Frameworks',
    categorySlug: 'frontend',
    level: 'Intermediate',
    duration: '16 Hours',
    studentsCount: 1640,
    rating: 4.9,
    reviewsCount: 198,
    instructor: {
      name: 'Fikadu Fikre',
      title: 'Senior Full-Stack Instructor',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Instructor',
    },
    badgeText: 'React',
    badgeBg: 'bg-sky-500 text-white',
    objectives: [
      'Think in reusable React components and JSX',
      'Manage state and side effects using useState and useEffect',
      'Implement multi-page navigation with React Router',
      'Fetch and submit data cleanly with Axios',
    ],
    modules: [
      {
        id: 301,
        title: '1. React Core Concepts',
        lessons: [
          { id: 3001, title: 'Components, JSX & Props', duration: '15 min', isPreview: true },
          { id: 3002, title: 'Interactive State with useState', duration: '20 min', isPreview: false },
        ],
      },
    ],
    reviews: [
      { id: 4, user: 'Abebe Kebede', rating: 5, date: 'Nov 20, 2026', comment: 'Best React course for practical project building.' },
    ],
  },
  {
    id: 4,
    slug: 'nodejs-express-mysql',
    title: 'Node.js, Express & MySQL APIs',
    shortDesc: 'Create secure, scalable RESTful APIs with authentication, validation, and relational databases.',
    description:
      'Learn backend engineering using Node.js, Express.js, and MySQL. Design normalized schemas, secure endpoints with JWT, and build real-world APIs.',
    category: 'Backend & APIs',
    categorySlug: 'backend',
    level: 'Intermediate',
    duration: '18 Hours',
    studentsCount: 1320,
    rating: 4.7,
    reviewsCount: 154,
    instructor: {
      name: 'Daniel Bekele',
      title: 'Backend Architect',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Daniel',
    },
    badgeText: 'Node',
    badgeBg: 'bg-emerald-600 text-white',
    objectives: [
      'Build layered Express REST APIs (Routes, Controllers, Services)',
      'Design normalized MySQL tables with foreign keys',
      'Implement secure authentication and role-based authorization',
    ],
    modules: [
      {
        id: 401,
        title: '1. Express Server Fundamentals',
        lessons: [
          { id: 4001, title: 'Setting Up Express & Middleware', duration: '14 min', isPreview: true },
          { id: 4002, title: 'Connecting MySQL with mysql2', duration: '19 min', isPreview: false },
        ],
      },
    ],
    reviews: [],
  },
  {
    id: 5,
    slug: 'git-github-workflow',
    title: 'Git & GitHub Mastery',
    shortDesc: 'Collaborate like a pro with branches, pull requests, merge conflict resolution, and CI basics.',
    description:
      'Master version control from your first commit to collaborative team workflows on GitHub.',
    category: 'DevOps & Git',
    categorySlug: 'devops',
    level: 'Beginner',
    duration: '6 Hours',
    studentsCount: 1150,
    rating: 4.8,
    reviewsCount: 112,
    instructor: {
      name: 'Daniel Bekele',
      title: 'Backend Architect',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Daniel',
    },
    badgeText: 'Git',
    badgeBg: 'bg-rose-600 text-white',
    objectives: [
      'Track code changes cleanly with meaningful commits',
      'Work with feature branches and pull requests',
      'Resolve merge conflicts without losing work',
    ],
    modules: [
      {
        id: 501,
        title: '1. Version Control Basics',
        lessons: [
          { id: 5001, title: 'Init, Stage, Commit & Status', duration: '10 min', isPreview: true },
        ],
      },
    ],
    reviews: [],
  },
  {
    id: 6,
    slug: 'mysql-database-design',
    title: 'MySQL & Relational Design',
    shortDesc: 'Design normalized schemas, write fast JOIN queries, indexes, and aggregate analytics.',
    description:
      'Understand relational database modeling, ER diagrams, primary/foreign keys, and practical SQL queries for full-stack applications.',
    category: 'Databases & SQL',
    categorySlug: 'databases',
    level: 'Advanced',
    duration: '14 Hours',
    studentsCount: 940,
    rating: 4.8,
    reviewsCount: 89,
    instructor: {
      name: 'Selam Alemu',
      title: 'UI/UX & Frontend Engineer',
      avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Selam',
    },
    badgeText: 'SQL',
    badgeBg: 'bg-indigo-600 text-white',
    objectives: [
      'Normalize database schemas to 3NF',
      'Write complex JOINs, subqueries, and aggregations',
      'Optimize query performance using indexes',
    ],
    modules: [
      {
        id: 601,
        title: '1. Relational Modeling',
        lessons: [
          { id: 6001, title: 'Tables, Primary Keys & Foreign Keys', duration: '16 min', isPreview: true },
        ],
      },
    ],
    reviews: [],
  },
];

export const MOCK_CERTIFICATES = {
  'CERT-20261125-001': {
    code: 'CERT-20261125-001',
    learnerName: 'Fikadu Fikre',
    courseTitle: 'JavaScript Essentials',
    issueDate: 'November 25, 2026',
    instructor: 'Fikadu Fikre',
    score: '94%',
    status: 'valid',
  },
  'CERT-20261120-002': {
    code: 'CERT-20261120-002',
    learnerName: 'Selam Alemu',
    courseTitle: 'HTML5 & CSS3 Mastery',
    issueDate: 'November 20, 2026',
    instructor: 'Selam Alemu',
    score: '91%',
    status: 'valid',
  },
  'CERT-20261124-003': {
    code: 'CERT-20261124-003',
    learnerName: 'Daniel Bekele',
    courseTitle: 'HTML5 & CSS3 Mastery',
    issueDate: 'November 24, 2026',
    instructor: 'Selam Alemu',
    score: '82%',
    status: 'revoked',
  },
};