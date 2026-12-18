import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Rocket,
  Eye,
  Headphones,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Code2,
} from 'lucide-react';
import { Button } from '../../components/common/UI';

const TEAM_MEMBERS = [
  {
    id: 1,
    name: 'Dr. Michael Tesfaye',
    role: 'Founder & CEO',
    avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Michael+Tesfaye&backgroundColor=e2e8f0&textColor=0f172a',
  },
  {
    id: 2,
    name: 'Sara Ahmed',
    role: 'Head of Education',
    avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Sara+Ahmed&backgroundColor=e2e8f0&textColor=0f172a',
  },
  {
    id: 3,
    name: 'Daniel Bekele',
    role: 'Chief Technology Officer',
    avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Daniel+Bekele&backgroundColor=e2e8f0&textColor=0f172a',
  },
  {
    id: 4,
    name: 'Marta Elias',
    role: 'Head of Product',
    avatar: 'https://api.dicebear.com/9.x/initials/svg?seed=Marta+Elias&backgroundColor=e2e8f0&textColor=0f172a',
  },
];

const METRICS = [
  { value: '8,500+', label: 'Active Learners' },
  { value: '750+', label: 'Lessons & Labs' },
  { value: '1,250+', label: 'Verified Certificates' },
];

const WHY_CHOOSE_US = [
  {
    id: 1,
    title: 'Instant Browser Sandbox',
    description:
      'Practice HTML, CSS, and JavaScript directly in the browser with live preview and console output.',
    icon: Headphones,
  },
  {
    id: 2,
    title: 'Structured Engineering Tracks',
    description:
      'Modular courses built by practicing engineers covering frontend, backend, and relational databases.',
    icon: GraduationCap,
  },
  {
    id: 3,
    title: 'Verifiable Credentials',
    description:
      'Earn downloadable PDF certificates backed by unique verification IDs and scannable QR codes.',
    icon: ShieldCheck,
  },
];

export default function AboutUsPage() {
  const { hash } = useLocation();
  const activeSection = hash ? hash.replace('#', '') : '';

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return undefined;
    }

    const targetId = hash.replace('#', '');
    const timer = setTimeout(() => {
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [hash]);

  return (
    <div>
      {/* Clean Split-Editorial Hero */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                About EduLearn
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
                Practical software education built around writing real code
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                EduLearn replaces passive tutorials with structured curricula, a sandboxed browser
                editor, automated exercise checks, and verifiable completion certificates.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/courses">
                  <Button size="lg">
                    Explore Catalog <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/playground">
                  <Button variant="secondary" size="lg">
                    <Code2 className="h-4 w-4" /> Open Sandbox
                  </Button>
                </Link>
              </div>

              {/* Section Navigation */}
              <div className="mt-8 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-5 text-xs font-medium">
                {[
                  { id: 'story', label: 'Our Story' },
                  { id: 'team', label: 'Leadership' },
                  { id: 'why-us', label: 'Methodology' },
                ].map((item) => (
                  <Link
                    key={item.id}
                    to={`/about#${item.id}`}
                    className={`transition-colors ${
                      activeSection === item.id
                        ? 'text-brand-600 underline underline-offset-4'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Visual + Compact Metrics */}
            <div className="space-y-4 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
                <img
                  src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80"
                  alt="Learners collaborating on software projects"
                  className="h-64 w-full object-cover sm:h-72"
                />
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-200/80 rounded-xl border border-slate-200/80 bg-surface py-3.5 text-center">
                {METRICS.map((item) => (
                  <div key={item.label} className="px-2">
                    <p className="text-lg font-bold tracking-tight text-slate-900 tabular-nums">
                      {item.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
        {/* Story, Mission & Vision */}
        <section
          id="story"
          className={`scroll-mt-24 rounded-2xl transition ${
            activeSection === 'story' ? 'ring-1 ring-brand-600/30 p-6 bg-white' : ''
          }`}
        >
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">Our Story</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                EduLearn was built to bridge the gap between reading documentation and shipping
                working software. Too many learners stall when tutorials lack a safe environment to
                experiment, debug, and verify their understanding.
              </p>
              <p className="text-sm leading-relaxed text-slate-600">
                By uniting modular lessons, an in-browser code sandbox, auto-graded exercises, and
                publicly verifiable certificates, we give students and instructors one focused
                workspace.
              </p>
              <ul className="space-y-2 pt-1 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Sandboxed HTML, CSS, and JavaScript editor with live console</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Dedicated workspaces for students, instructors, and administrators</span>
                </li>
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              <div className="rounded-xl border border-slate-200/80 bg-white p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                  <Rocket className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">Mission</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Equip every learner with interactive tutorials, instant feedback, and transparent
                  progress tracking so anyone can build real engineering skills.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                  <Eye className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">Vision</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Make practical, verifiable programming education accessible across universities,
                  bootcamps, and independent learning communities.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Team */}
        <section
          id="team"
          className={`scroll-mt-24 rounded-2xl transition ${
            activeSection === 'team' ? 'ring-1 ring-brand-600/30 p-6 bg-white' : ''
          }`}
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">Leadership</h2>
              <p className="mt-1 text-xs text-slate-500">
                The educators and engineers behind EduLearn
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4"
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="h-12 w-12 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900">{member.name}</h3>
                  <p className="truncate text-xs text-slate-500">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why Choose Us */}
        <section
          id="why-us"
          className={`scroll-mt-24 rounded-2xl transition ${
            activeSection === 'why-us' ? 'ring-1 ring-brand-600/30 p-6 bg-white' : ''
          }`}
        >
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              How EduLearn Works
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Designed for hands-on practice and verifiable outcomes
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/80 bg-white p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}