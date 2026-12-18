import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  Users,
  BarChart3,
  Layers,
  User,
  Settings,
  LogOut,
  Award,
  ClipboardList,
  MessageSquare,
  Flag,
  FolderTree,
  Search,
  Bell,
  Menu,
  X,
  ShieldCheck,
  Code2,
  Eye,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import BrandLogo from '../common/BrandLogo';
import EmailVerificationBanner from '../common/EmailVerificationBanner';

const MENU_SECTIONS = {
  student: [
    {
      title: 'Learning',
      items: [
        { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
        { label: 'My Courses', to: '/student/courses', icon: BookOpen },
        { label: 'Quizzes', to: '/student/quizzes', icon: ClipboardList },
        { label: 'Certificates', to: '/student/certificates', icon: Award },
        { label: 'Code Playground', to: '/playground', icon: Code2 },
      ],
    },
    {
      title: 'Account',
      items: [
        { label: 'Profile', to: '/student/profile', icon: User },
        { label: 'Settings', to: '/student/settings', icon: Settings },
      ],
    },
  ],
  instructor: [
    {
      title: 'Teaching',
      items: [
        { label: 'Dashboard', to: '/instructor', icon: LayoutDashboard, end: true },
        { label: 'My Courses', to: '/instructor/courses', icon: BookOpen, end: true },
        { label: 'Add Course', to: '/instructor/courses/new', icon: PlusCircle },
        { label: 'Content Manager', to: '/instructor/content', icon: Layers },
        { label: 'Students', to: '/instructor/students', icon: Users },
        { label: 'Analytics', to: '/instructor/analytics', icon: BarChart3 },
      ],
    },
    {
      title: 'Account',
      items: [
        { label: 'Profile', to: '/instructor/profile', icon: User },
        { label: 'Settings', to: '/instructor/settings', icon: Settings },
      ],
    },
  ],
  admin: [
    {
      title: 'Administration',
      items: [
        { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
        { label: 'Users', to: '/admin/users', icon: Users },
        { label: 'Courses', to: '/admin/courses', icon: BookOpen },
        { label: 'Categories', to: '/admin/categories', icon: FolderTree },
        { label: 'Reviews', to: '/admin/reviews', icon: MessageSquare },
        { label: 'Reports', to: '/admin/reports', icon: Flag },
        { label: 'Certificates', to: '/admin/certificates', icon: Award },
      ],
    },
    {
      title: 'System & Account',
      items: [
        { label: 'Profile', to: '/admin/profile', icon: User },
        { label: 'Settings & Logs', to: '/admin/settings', icon: Settings },
      ],
    },
  ],
};

const WORKSPACE_TABS = [
  { id: 'admin', label: 'Admin', to: '/admin' },
  { id: 'instructor', label: 'Instructor', to: '/instructor' },
  { id: 'student', label: 'Student', to: '/student' },
];

export default function DashboardLayout({ role }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [attentionCount, setAttentionCount] = useState(0);

  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const isSuperAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const isAdminPreview = isSuperAdmin && role !== 'admin';

  const sections = MENU_SECTIONS[role] || MENU_SECTIONS.student;
  const profilePath = isSuperAdmin ? '/admin/profile' : `/${role}/profile`;

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    let active = true;

    api
      .get('/admin/dashboard')
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || {};
        const pending = Number(data?.courses?.pending_courses || 0);
        const reports = Number(data?.reports?.open_reports || 0);
        setAttentionCount(pending + reports);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isSuperAdmin, role]);

  const confirmLogout = () => {
    setShowSignOutModal(false);
    navigate('/', { replace: true });
    logout();
    toast.success('You have been signed out.');
  };

  const handleLogoutClick = () => {
    if (isSuperAdmin || role === 'admin') {
      setShowSignOutModal(true);
      return;
    }
    confirmLogout();
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/courses?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 text-slate-300 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Logo */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="EduLearn Home"
            className="cursor-pointer"
          >
            <BrandLogo theme="dark" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-slate-400 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Profile Card inside Sidebar */}
        <Link
          to={profilePath}
          onClick={() => setSidebarOpen(false)}
          className="group flex flex-col items-center border-b border-white/10 px-6 py-5 transition hover:bg-navy-800/50"
        >
          <img
            src={user?.avatar}
            alt={user?.name}
            className="h-14 w-14 rounded-full border-2 border-brand-600 bg-navy-800 object-cover transition group-hover:scale-105"
          />
          <h3 className="mt-2.5 text-sm font-semibold text-white group-hover:text-blue-300">
            {user?.name}
          </h3>
          <p className="text-xs capitalize text-slate-400">
            {isSuperAdmin ? 'Administrator' : user?.title || role}
          </p>
          {isSuperAdmin && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-brand-600/20 px-2.5 py-0.5 text-[10px] font-semibold text-blue-300">
              <ShieldCheck className="h-3 w-3" />
              {role === 'admin'
                ? 'Admin Workspace'
                : `${role.charAt(0).toUpperCase() + role.slice(1)} Preview`}
            </span>
          )}
        </Link>

        {/* Mobile/Tablet Workspace Switcher */}
        {isSuperAdmin && (
          <div className="border-b border-white/10 px-3 py-3 md:hidden">
            <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Switch Workspace
            </p>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-navy-800 p-1">
              {WORKSPACE_TABS.map((tab) => (
                <Link
                  key={tab.id}
                  to={tab.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`rounded-md py-1.5 text-center text-[11px] font-semibold transition ${
                    role === tab.id
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Focused Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.title} className="space-y-1">
              <p className="px-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {section.title}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Logout Button */}
        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogoutClick}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex max-w-md flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={handleSearchSubmit} className="relative hidden flex-1 sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalog courses & press Enter..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm outline-none transition focus:border-brand-600 focus:bg-white"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            {isSuperAdmin && (
              <div
                className="hidden items-center gap-0.5 rounded-lg border border-slate-200/90 bg-slate-50 p-1 md:flex"
                role="tablist"
                aria-label="Workspace switcher"
              >
                {WORKSPACE_TABS.map((tab) => {
                  const active = role === tab.id;
                  return (
                    <Link
                      key={tab.id}
                      to={tab.to}
                      role="tab"
                      aria-selected={active}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? 'bg-brand-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </div>
            )}

            <Link
              to="/"
              title="Open Public Site"
              aria-label="Open Public Site"
              className="hidden items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 xl:inline-flex"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </Link>

            <Link
              to={isSuperAdmin ? '/admin/reports' : '/courses'}
              aria-label="Notifications"
              title={
                isSuperAdmin
                  ? attentionCount > 0
                    ? `${attentionCount} moderation item${attentionCount === 1 ? '' : 's'} need attention`
                    : 'All moderation queues are clear'
                  : 'Explore Courses'
              }
              className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <Bell className="h-5 w-5" />
              {isSuperAdmin && attentionCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
              )}
            </Link>

            <Link
              to={profilePath}
              title="View Profile"
              aria-label="Go to profile"
              className="shrink-0 rounded-full ring-2 ring-transparent transition hover:ring-brand-600"
            >
              <img
                src={user?.avatar}
                alt={user?.name}
                className="h-9 w-9 rounded-full border border-slate-200 bg-slate-100 object-cover"
              />
            </Link>
          </div>
        </header>

        {/* Admin Preview Banner */}
        {isAdminPreview && (
          <div className="border-b border-blue-200/80 bg-blue-50/90 px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 shrink-0 text-brand-600" />
                <span>
                  <span className="font-semibold">Admin Preview:</span> Viewing the{' '}
                  <span className="font-semibold capitalize">{role}</span> workspace with full
                  platform permissions.
                </span>
              </div>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-600 transition hover:bg-blue-50"
              >
                <ArrowLeft className="h-3 w-3" /> Back to Admin
              </Link>
            </div>
          </div>
        )}

        {/* Soft Email Verification Banner */}
        <EmailVerificationBanner />

        {/* Active Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Admin Confirm Sign Out Modal */}
      {showSignOutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
              <LogOut className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">Confirm Sign Out</h3>
            <p className="mt-2 text-sm text-slate-500">
              Are you sure you want to sign out from the EduLearn Admin Panel?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowSignOutModal(false)}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}