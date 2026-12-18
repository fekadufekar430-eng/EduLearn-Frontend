import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Code2, Sparkles } from 'lucide-react';
import CodeSandbox from '../../components/editor/CodeSandbox';
import AiTutorDrawer from '../../components/ai/AiTutorDrawer';

const STARTER_TEMPLATES = [
  {
    id: 'js-console',
    name: 'JavaScript Console',
    defaultTab: 'js',
    html: '<div id="app">\n  <h2>JavaScript Sandbox</h2>\n  <p id="output">Check the Console panel below.</p>\n</div>',
    css: 'h2 { margin: 0 0 8px; font-size: 18px; }\np { margin: 0; color: #475569; font-size: 14px; }',
    js: `const learners = [
  { name: 'Sara', score: 92 },
  { name: 'Dawit', score: 85 },
  { name: 'Hana', score: 98 },
];

const average = learners.reduce((sum, l) => sum + l.score, 0) / learners.length;

console.log('Learners:', learners);
console.log('Average score:', average.toFixed(1));

document.getElementById('output').textContent =
  'Computed average for ' + learners.length + ' learners: ' + average.toFixed(1);`,
  },
  {
    id: 'interactive-counter',
    name: 'HTML + CSS + JS Counter',
    defaultTab: 'html',
    html: `<div class="card">
  <h2>Click Counter</h2>
  <p class="count" id="count">0</p>
  <div class="actions">
    <button id="dec">-1</button>
    <button id="reset">Reset</button>
    <button id="inc">+1</button>
  </div>
</div>`,
    css: `.card {
  max-width: 280px;
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  text-align: center;
}
.count {
  font-size: 36px;
  font-weight: 700;
  margin: 12px 0;
  color: #2563eb;
}
.actions { display: flex; gap: 8px; justify-content: center; }
button {
  padding: 6px 14px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  cursor: pointer;
  font-weight: 600;
}
button:hover { background: #e2e8f0; }`,
    js: `let count = 0;
const countEl = document.getElementById('count');

function render() {
  countEl.textContent = count;
  console.log('Count updated:', count);
}

document.getElementById('inc').addEventListener('click', () => { count++; render(); });
document.getElementById('dec').addEventListener('click', () => { count--; render(); });
document.getElementById('reset').addEventListener('click', () => { count = 0; render(); });`,
  },
  {
    id: 'async-js',
    name: 'Async / Promises',
    defaultTab: 'js',
    html: '<p id="status">Running async task...</p>',
    css: 'p { font-size: 14px; color: #334155; }',
    js: `function delay(ms, value) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

async function main() {
  console.info('Starting async pipeline...');
  const step1 = await delay(300, 'Loaded user profile');
  console.log('Step 1:', step1);

  const step2 = await delay(300, 'Fetched course progress');
  console.log('Step 2:', step2);

  document.getElementById('status').textContent = 'Done: ' + step2;
}

main();`,
  },
  {
    id: 'blank',
    name: 'Blank Canvas',
    defaultTab: 'js',
    html: '',
    css: '',
    js: `console.log('Ready to code!');`,
  },
];

export default function CodePlaygroundPage() {
  const [selectedId, setSelectedId] = useState(STARTER_TEMPLATES[0].id);
  const template =
    STARTER_TEMPLATES.find((t) => t.id === selectedId) || STARTER_TEMPLATES[0];

  const [liveCode, setLiveCode] = useState({
    html: template.html,
    css: template.css,
    js: template.js,
  });
  const [aiOpen, setAiOpen] = useState(false);

  const handleSelectTemplate = (nextId) => {
    setSelectedId(nextId);
    const nextTpl = STARTER_TEMPLATES.find((t) => t.id === nextId) || STARTER_TEMPLATES[0];
    setLiveCode({ html: nextTpl.html, css: nextTpl.css, js: nextTpl.js });
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {/* Compact Header */}
      <header className="border-b border-slate-800 bg-navy-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Link>
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-blue-400" />
              <h1 className="text-sm font-semibold tracking-tight">Code Playground</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedId}
              onChange={(e) => handleSelectTemplate(e.target.value)}
              aria-label="Starter template"
              className="rounded-md border border-white/15 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 outline-none focus:border-brand-600 cursor-pointer"
            >
              {STARTER_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" /> Ask AI
            </button>
          </div>
        </div>
      </header>

      {/* Full Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
        <CodeSandbox
          initialHtml={template.html}
          initialCss={template.css}
          initialJs={template.js}
          defaultTab={template.defaultTab}
          onCodeChange={setLiveCode}
          height="calc(100vh - 150px)"
        />
      </main>

      <AiTutorDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        mode="playground"
        context={{ code: liveCode }}
      />
    </div>
  );
}