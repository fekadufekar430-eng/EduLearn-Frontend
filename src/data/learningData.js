export const PLAYGROUND_TEMPLATES = [
  {
    id: 'starter-card',
    name: 'Interactive Card (HTML/CSS/JS)',
    html: `<div class="card">
  <h1>Hello, EduLearn!</h1>
  <p id="message">Edit the code and click <strong>Run Code</strong>.</p>
  <button id="btn">Click Me (0)</button>
</div>`,
    css: `body {
  font-family: system-ui, sans-serif;
  background: #f4f7fe;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
}
.card {
  background: white;
  padding: 2rem;
  border-radius: 16px;
  box-shadow: 0 10px 25px rgba(15, 27, 56, 0.1);
  text-align: center;
  max-width: 340px;
}
h1 { color: #0f1b38; margin-top: 0; }
button {
  background: #2563eb;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}
button:hover { background: #1d4ed8; }`,
    js: `let count = 0;
const btn = document.getElementById('btn');
const msg = document.getElementById('message');

btn.addEventListener('click', () => {
  count++;
  btn.textContent = \`Click Me (\${count})\`;
  msg.textContent = \`You clicked the button \${count} time(s)!\`;
  console.log('Button clicked:', count);
});`,
  },
  {
    id: 'flexbox-nav',
    name: 'Flexbox Navbar (HTML/CSS)',
    html: `<nav class="navbar">
  <span class="logo">EduLearn</span>
  <div class="links">
    <a href="#">Courses</a>
    <a href="#">Editor</a>
    <a href="#">Quizzes</a>
  </div>
</nav>`,
    css: `body { margin: 0; font-family: system-ui, sans-serif; background: #f8fafc; }
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #0f1b38;
  color: white;
  padding: 1rem 2rem;
}
.logo { font-weight: 700; font-size: 1.2rem; }
.links { display: flex; gap: 1.5rem; }
.links a { color: #cbd5e1; text-decoration: none; font-size: 0.9rem; }
.links a:hover { color: white; }`,
    js: `console.log('Flexbox navbar loaded!');`,
  },
];

export const LESSON_CONTENT = {
  1001: {
    id: 1001,
    courseId: 1,
    title: 'What is JavaScript & How It Runs',
    duration: '10 min',
    summary: 'Learn how JavaScript brings web pages to life directly inside your browser.',
    sections: [
      {
        heading: 'Why JavaScript Matters',
        body: 'HTML builds the structure of a page, CSS styles how it looks, and JavaScript makes it interactive. Every modern browser has a built-in JavaScript engine that executes code immediately.',
      },
      {
        heading: 'Updating the Page with JavaScript',
        body: 'You can select any HTML element using document.getElementById() and update its text or styles in response to user actions like clicks.',
      },
    ],
    codeExample: {
      title: 'Example: Interactive Greeting',
      html: `<h2 id="greeting">Welcome, Learner!</h2>
<button onclick="changeGreeting()">Say Hello</button>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; }
button { background: #2563eb; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; }`,
      js: `function changeGreeting() {
  const el = document.getElementById('greeting');
  el.textContent = 'JavaScript is running live!';
  console.log('Greeting updated!');
}`,
    },
    exerciseId: 'ex-js-101',
    quizId: 'quiz-js-1',
  },
  1002: {
    id: 1002,
    courseId: 1,
    title: 'Variables: let, const, and Data Types',
    duration: '15 min',
    summary: 'Store and manipulate data safely using let and const in modern ES6+ JavaScript.',
    sections: [
      {
        heading: 'Declaring Variables with const and let',
        body: 'Use const by default for values that should not be reassigned. Use let when a variable needs to change over time, such as a score counter or loop index.',
      },
      {
        heading: 'Common Data Types',
        body: 'JavaScript supports strings ("EduLearn"), numbers (42), booleans (true/false), arrays ([1, 2, 3]), and objects ({ name: "Ada" }).',
      },
    ],
    codeExample: {
      title: 'Example: Working with Variables',
      html: `<div id="output"></div>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }`,
      js: `const courseName = 'JavaScript Essentials';
let completedLessons = 2;
completedLessons += 1;

document.getElementById('output').textContent =
  \`\${courseName} — Completed: \${completedLessons} lessons\`;
console.log({ courseName, completedLessons });`,
    },
    exerciseId: 'ex-js-102',
    quizId: 'quiz-js-1',
  },
  2001: {
    id: 2001,
    courseId: 2,
    title: 'HTML Document Structure & Tags',
    duration: '12 min',
    summary: 'Structure accessible web pages with semantic HTML5 elements.',
    sections: [
      {
        heading: 'Semantic HTML Elements',
        body: 'Using meaningful tags like <header>, <main>, <article>, and <footer> helps both screen readers and search engines understand your page layout.',
      },
    ],
    codeExample: {
      title: 'Example: Semantic Article Card',
      html: `<article class="post">
  <h2>Semantic HTML5</h2>
  <p>Clean markup makes websites accessible and maintainable.</p>
</article>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; }
.post { border-left: 4px solid #2563eb; padding: 12px 16px; background: #eff6ff; border-radius: 6px; }`,
      js: `console.log('Semantic HTML example ready');`,
    },
    exerciseId: 'ex-html-201',
    quizId: 'quiz-html-1',
  },
};

export const EXERCISES = {
  'ex-js-101': {
    id: 'ex-js-101',
    lessonId: 1001,
    title: 'Exercise: Build a Sum Function & Display Result',
    difficulty: 'Beginner',
    instructions: [
      'Create a JavaScript function named addNumbers(a, b) that returns the sum of a and b.',
      'Ensure there is an HTML element with id="result" whose textContent shows the result of addNumbers(10, 5) — i.e., "15".',
    ],
    starterCode: {
      html: `<h3>Calculator Output</h3>
<p id="result">0</p>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; }
#result { font-size: 2rem; font-weight: bold; color: #2563eb; }`,
      js: `// 1. Complete the function below
function addNumbers(a, b) {
  // return the sum
}

// 2. Display addNumbers(10, 5) inside #result
const resultEl = document.getElementById('result');
`,
    },
    // እነዚህ tests በ sandboxed iframe ውስጥ በራሳቸው ይፈተሻሉ
    tests: [
      {
        name: 'HTML contains an element with id="result"',
        check: `Boolean(document.getElementById('result'))`,
      },
      {
        name: 'addNumbers(2, 3) returns 5',
        check: `typeof addNumbers === 'function' && addNumbers(2, 3) === 5`,
      },
      {
        name: 'addNumbers(10, 25) returns 35',
        check: `typeof addNumbers === 'function' && addNumbers(10, 25) === 35`,
      },
      {
        name: '#result displays "15" on the page',
        check: `document.getElementById('result')?.textContent?.trim() === '15'`,
      },
    ],
  },
  'ex-js-102': {
    id: 'ex-js-102',
    lessonId: 1002,
    title: 'Exercise: Greet Learner Function',
    difficulty: 'Beginner',
    instructions: [
      'Define a function greetUser(name) that returns "Hello, <name>!" (for example, greetUser("Abebe") returns "Hello, Abebe!").',
      'Set the textContent of #welcome to greetUser("EduLearn").',
    ],
    starterCode: {
      html: `<h2 id="welcome">Waiting...</h2>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f1b38; }`,
      js: `function greetUser(name) {
  // return "Hello, " + name + "!"
}

// Update #welcome element below
`,
    },
    tests: [
      {
        name: 'greetUser("Abebe") returns "Hello, Abebe!"',
        check: `typeof greetUser === 'function' && greetUser('Abebe') === 'Hello, Abebe!'`,
      },
      {
        name: 'greetUser("EduLearn") returns "Hello, EduLearn!"',
        check: `typeof greetUser === 'function' && greetUser('EduLearn') === 'Hello, EduLearn!'`,
      },
      {
        name: '#welcome displays "Hello, EduLearn!"',
        check: `document.getElementById('welcome')?.textContent?.trim() === 'Hello, EduLearn!'`,
      },
    ],
  },
  'ex-html-201': {
    id: 'ex-html-201',
    lessonId: 2001,
    title: 'Exercise: Create a Styled Profile Card',
    difficulty: 'Beginner',
    instructions: [
      'Create a <div class="profile-card"> container.',
      'Inside it, include an <h1> with your name or "EduLearn Student" and a <p> bio.',
      'Style .profile-card with a visible background or border in CSS.',
    ],
    starterCode: {
      html: `<!-- Create your .profile-card below -->
`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; }
.profile-card {
  padding: 16px;
  border-radius: 12px;
}`,
      js: ``,
    },
    tests: [
      {
        name: 'Contains a container with class="profile-card"',
        check: `Boolean(document.querySelector('.profile-card'))`,
      },
      {
        name: 'Contains a non-empty <h1> inside .profile-card',
        check: `Boolean(document.querySelector('.profile-card h1')?.textContent?.trim())`,
      },
      {
        name: 'Contains a non-empty <p> inside .profile-card',
        check: `Boolean(document.querySelector('.profile-card p')?.textContent?.trim())`,
      },
    ],
  },
};

export const QUIZZES = {
  'quiz-js-1': {
    id: 'quiz-js-1',
    courseId: 1,
    title: 'JavaScript Fundamentals Quiz',
    durationMinutes: 10,
    passScore: 70,
    questions: [
      {
        id: 'q1',
        type: 'single_choice',
        points: 25,
        prompt: 'Which keyword declares a block-scoped variable that CANNOT be reassigned?',
        options: ['var', 'let', 'const', 'static'],
        correctAnswer: 'const',
      },
      {
        id: 'q2',
        type: 'true_false',
        points: 25,
        prompt: 'JavaScript code in EduLearn runs safely inside a sandboxed browser iframe rather than on the backend server.',
        options: ['True', 'False'],
        correctAnswer: 'True',
      },
      {
        id: 'q3',
        type: 'multiple_choice',
        points: 25,
        prompt: 'Select ALL valid primitive data types in JavaScript:',
        options: ['string', 'boolean', 'stylesheet', 'number'],
        correctAnswer: ['string', 'boolean', 'number'],
      },
      {
        id: 'q4',
        type: 'short_answer',
        points: 25,
        prompt: 'Briefly explain the difference between == and === in JavaScript.',
        placeholder: 'Write a concise 1–2 sentence explanation...',
      },
    ],
  },
  'quiz-html-1': {
    id: 'quiz-html-1',
    courseId: 2,
    title: 'HTML5 & CSS3 Basics Quiz',
    durationMinutes: 8,
    passScore: 70,
    questions: [
      {
        id: 'hq1',
        type: 'single_choice',
        points: 50,
        prompt: 'Which HTML5 tag best represents the primary content area of a document?',
        options: ['<div>', '<main>', '<section>', '<span>'],
        correctAnswer: '<main>',
      },
      {
        id: 'hq2',
        type: 'true_false',
        points: 50,
        prompt: 'CSS Flexbox uses display: flex on the parent container to align child items.',
        options: ['True', 'False'],
        correctAnswer: 'True',
      },
    ],
  },
};