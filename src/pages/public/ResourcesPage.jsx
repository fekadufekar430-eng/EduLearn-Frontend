import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  ShieldCheck,
  FileText,
  Download,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { Badge, Button } from '../../components/common/UI';
import Modal from '../../components/common/Modal';

const BLOG_POSTS = [
  {
    id: 1,
    title: '10 Tips to Learn Programming Faster',
    date: 'Nov 15, 2026',
    tag: 'Study Guide',
    image:
      'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Practical habits—from active coding in sandboxes to spaced repetition—that accelerate mastery.',
    body: 'Focus on writing code every single day rather than only watching videos. After reading a lesson, immediately modify the starter code in the EduLearn Sandbox, break it intentionally, and fix it. Solving small auto-graded exercises builds muscle memory far faster than passive note-taking.',
  },
  {
    id: 2,
    title: 'How Sandboxed Browser Editors Keep Code Safe',
    date: 'Nov 10, 2026',
    tag: 'Engineering',
    image:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Understand how iframe sandboxing lets learners run HTML, CSS, and JS safely without risking the server.',
    body: 'Executing untrusted learner code directly on a backend server creates serious security risks. EduLearn isolates HTML, CSS, and JavaScript inside a restricted browser iframe using sandbox="allow-scripts", ensuring instant live previews and automated exercise checks while keeping user sessions protected.',
  },
  {
    id: 3,
    title: 'Mastering Relational Database Design for Full-Stack Apps',
    date: 'Nov 04, 2026',
    tag: 'Databases',
    image:
      'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Learn how primary keys, foreign keys, and 3NF normalization keep MySQL applications clean and scalable.',
    body: 'A strong relational schema separates users, courses, modules, lessons, enrollments, exercises, and quiz attempts cleanly. Using foreign keys enforces referential integrity so orphaned records never corrupt student progress or certificates.',
  },
];

const DOWNLOADABLE_GUIDES = [
  {
    id: 1,
    title: 'JavaScript ES6+ Cheat Sheet',
    format: 'TXT Guide',
    size: '4 KB',
    filename: 'edulearn-javascript-es6-cheatsheet.txt',
    content: `EDULEARN — JAVASCRIPT ES6+ CHEAT SHEET\n======================================\n1. Variables: Use const by default, let when reassigning.\n2. Arrow Functions: const add = (a, b) => a + b;\n3. Destructuring: const { title, level } = course;\n4. Array Methods: map(), filter(), reduce(), find().\n5. Async/Await: const res = await fetch('/api/courses');\n`,
  },
  {
    id: 2,
    title: 'HTML5 & CSS3 Responsive Web Guide',
    format: 'TXT Guide',
    size: '4 KB',
    filename: 'edulearn-html-css-guide.txt',
    content: `EDULEARN — HTML5 & CSS3 RESPONSIVE GUIDE\n========================================\n1. Semantic Tags: <header>, <nav>, <main>, <article>, <footer>.\n2. Flexbox: display: flex; justify-content: space-between; align-items: center;\n3. CSS Grid: display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem;\n4. Mobile-First: Design base styles for small screens, then scale up.\n`,
  },
  {
    id: 3,
    title: 'MySQL & REST API Handbook',
    format: 'TXT Guide',
    size: '4 KB',
    filename: 'edulearn-mysql-rest-handbook.txt',
    content: `EDULEARN — MYSQL & REST API HANDBOOK\n====================================\n1. HTTP Methods: GET (read), POST (create), PATCH/PUT (update), DELETE (remove).\n2. Joins: INNER JOIN, LEFT JOIN on foreign keys.\n3. Security: Hash passwords, use Bearer tokens, validate every request body.\n`,
  },
];

const FAQ_ITEMS = [
  {
    id: 1,
    question: 'How do I enroll in a course on EduLearn?',
    answer:
      'Create a free student account, browse the Course Catalog, open any course details page, and click "Enroll — Free". Preview lessons are also open before enrolling.',
  },
  {
    id: 2,
    question: 'How do I earn and verify a certificate?',
    answer:
      'Complete all published lessons and pass the required final assessment for the course. Your certificate will appear under Certificates with a downloadable PDF and QR verification code.',
  },
  {
    id: 3,
    question: 'Do I need to install software to practice coding?',
    answer:
      'No. EduLearn includes a built-in Monaco Code Editor with HTML, CSS, and JavaScript tabs, live preview, console output, and exercise submission directly in your browser.',
  },
  {
    id: 4,
    question: 'How can I become an instructor on the platform?',
    answer:
      'Select Instructor during registration, or contact an EduLearn administrator to update your account role.',
  },
];

export default function ResourcesPage() {
  const toast = useToast();
  const [openFaqId, setOpenFaqId] = useState(1);
  const [activePost, setActivePost] = useState(null);
  const [showContact, setShowContact] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const handleDownloadGuide = (guide) => {
    const blob = new Blob([guide.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = guide.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${guide.title}.`);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) return;
    toast.success('Support message sent. We will reply shortly.');
    setContactForm({ name: '', email: '', message: '' });
    setShowContact(false);
  };

  return (
    <div>
      {/* Clean Header */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Resources
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Interactive tools, engineering articles, reference guides, and frequently asked
              questions.
            </p>
          </div>

          <div className="mt-6 grid max-w-2xl gap-3 sm:grid-cols-2">
            <Link
              to="/playground"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-surface p-4 transition-colors hover:border-slate-300"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-brand-600">
                    Code Playground
                  </p>
                  <p className="text-[11px] text-slate-500">Run HTML, CSS &amp; JS live</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </Link>

            <Link
              to="/verify"
              className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-surface p-4 transition-colors hover:border-slate-300"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900 group-hover:text-brand-600">
                    Verify Certificate
                  </p>
                  <p className="text-[11px] text-slate-500">Check ID or QR code</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Articles */}
        <section>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Articles</h2>
          <div className="mt-4 grid gap-5 md:grid-cols-3">
            {BLOG_POSTS.map((post) => (
              <article
                key={post.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-colors hover:border-slate-300"
              >
                <img
                  src={post.image}
                  alt={post.title}
                  loading="lazy"
                  className="h-40 w-full border-b border-slate-100 object-cover"
                />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <Badge color="slate">{post.tag}</Badge>
                    <span className="text-slate-400">{post.date}</span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900">{post.title}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-500">
                    {post.excerpt}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActivePost(post)}
                    className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:underline cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" /> Read article →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Reference Guides & FAQs */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Quick Reference Guides</h2>
              <p className="mt-0.5 text-xs text-slate-500">Downloadable cheat sheets for offline study</p>
            </div>

            <div className="divide-y divide-slate-100">
              {DOWNLOADABLE_GUIDES.map((guide) => (
                <div key={guide.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{guide.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {guide.format} · {guide.size}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadGuide(guide)}
                    className="shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-6">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Frequently Asked Questions</h2>
              <p className="mt-0.5 text-xs text-slate-500">Common questions about EduLearn</p>
            </div>

            <div className="space-y-2">
              {FAQ_ITEMS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="overflow-hidden rounded-lg border border-slate-200/80"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between gap-3 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-900 transition hover:bg-slate-100/70 cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="bg-white px-3.5 py-3 text-xs leading-relaxed text-slate-600">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Support Strip */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <HelpCircle className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Need assistance?</h2>
              <p className="text-xs text-slate-500">
                Contact support for help with enrollment, exercises, or certificates.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setShowContact(true)}>
            Contact Support <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </section>
      </div>

      {/* Article Reader Modal */}
      <Modal
        open={Boolean(activePost)}
        onClose={() => setActivePost(null)}
        title={activePost?.title}
        subtitle={activePost ? `${activePost.tag} · ${activePost.date}` : ''}
        size="md"
        footer={
          <Button size="sm" onClick={() => setActivePost(null)}>
            Close
          </Button>
        }
      >
        {activePost && (
          <p className="text-xs leading-relaxed text-slate-600">{activePost.body}</p>
        )}
      </Modal>

      {/* Contact Support Modal */}
      <Modal
        open={showContact}
        onClose={() => setShowContact(false)}
        title="Contact Support"
        size="sm"
      >
        <form onSubmit={handleContactSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="support-name" className="block text-xs font-medium text-slate-700">
              Name
            </label>
            <input
              id="support-name"
              type="text"
              required
              value={contactForm.name}
              onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
              placeholder="Abebe Kebede"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
          </div>
          <div>
            <label htmlFor="support-email" className="block text-xs font-medium text-slate-700">
              Email
            </label>
            <input
              id="support-email"
              type="email"
              required
              value={contactForm.email}
              onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
          </div>
          <div>
            <label htmlFor="support-msg" className="block text-xs font-medium text-slate-700">
              Message
            </label>
            <textarea
              id="support-msg"
              rows={3}
              required
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              placeholder="Describe your question..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-brand-600"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowContact(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Send Message
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}