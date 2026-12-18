import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  ArrowRight,
  Menu,
  X,
  Code2,
  ShieldCheck,
  BookOpen,
  Layers,
  Info,
  FileText,
  LayoutDashboard,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getAvatarUrl } from '../../utils/formatters';
import BrandLogo from '../common/BrandLogo';
import EmailVerificationBanner from '../common/EmailVerificationBanner';
import Footer from './Footer';

const DROPDOWN_MENUS = {
  courses: [
    { label: 'All Courses', desc: 'Complete catalog', to: '/courses', icon: BookOpen },
    { label: 'Beginner', desc: 'Foundations & web basics', to: '/courses?level=Beginner', icon: BookOpen },
    { label: 'Intermediate', desc: 'Frameworks & backend APIs', to: '/courses?level=Intermediate', icon: BookOpen },
    { label: 'Advanced', desc: 'Architecture & databases', to: '/courses?level=Advanced', icon: BookOpen },
  ],
  categories: [
    { label: 'All Categories', desc: 'Browse every track', to: '/categories', icon: Layers },
    { label: 'Web Development', desc: 'Frontend & responsive UI', to: '/courses?category=web-development', icon: Layers },
    { label: 'Programming', desc: 'JavaScript, Python & logic', to: '/courses?category=programming', icon: Layers },
    { label: 'Databases', desc: 'MySQL modeling & queries', to: '/courses?category=databases', icon: Layers },
  ],
  about: [
    { label: 'About EduLearn', desc: 'Story, mission & vision', to: '/about#story', icon: Info },
    { label: 'Team', desc: 'Instructors & engineering', to: '/about#team', icon: Info },
    { label: 'Methodology', desc: 'Interactive code & checks', to: '/about#why-us', icon: Info },
  ],
  resources: [
    { label: 'Guides & FAQs', desc: 'References & help center', to: '/resources', icon: FileText },
    { label: 'Code Playground', desc: 'Run HTML, CSS & JS live', to: '/playground', icon: Code2 },
    { label: 'Verify Certificate', desc: 'Validate ID or QR code', to: '/verify', icon: ShieldCheck },
  ],
};

const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/signed-out', '/verify-email'];

export default function PublicLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileMenuOpen(false);
    navigate(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : '/courses');
  };

  const toggleDropdown = (key) => {
    setUserMenuOpen(false);
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

  const closeAllMenus = () => {
    setOpenDropdown(null);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    closeAllMenus();
    navigate('/', { replace: true });
    await logout();
    toast.success('You have been signed out.');
  };

  const isAuthPage = AUTH_ROUTES.some(
    (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
  );
  const authLinkState = !isAuthPage && location.pathname !== '/' ? { from: location } : undefined;

  const dashboardPath = user ? `/${user.role}` : '/login';
  const profilePath = user ? `/${user.role}/profile` : '/login';
  const settingsPath = user ? `/${user.role}/settings` : '/login';
  const avatarSrc = user ? getAvatarUrl(user) : '';

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Search */}
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" onClick={closeAllMenus} aria-label="EduLearn Home">
              <BrandLogo theme="light" />
            </Link>

            <span className="hidden h-5 w-px bg-slate-200 xl:block" aria-hidden="true" />

            <form onSubmit={handleSearchSubmit} className="relative hidden w-56 lg:block xl:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none transition focus:border-brand-600 focus:bg-white"
              />
            </form>
          </div>

          {/* Center: Navigation */}
          <nav ref={navRef} className="hidden items-center gap-1 md:flex">
            <NavLink
              to="/"
              end
              onClick={closeAllMenus}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              Home
            </NavLink>

            {[
              { key: 'courses', label: 'Courses' },
              { key: 'categories', label: 'Categories' },
              { key: 'about', label: 'About' },
              { key: 'resources', label: 'Resources' },
            ].map((menu) => {
              const isOpen = openDropdown === menu.key;
              return (
                <div key={menu.key} className="relative">
                  <button
                    type="button"
                    onClick={() => toggleDropdown(menu.key)}
                    aria-expanded={isOpen}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                      isOpen
                        ? 'bg-slate-100 text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span>{menu.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-slate-700' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                      {DROPDOWN_MENUS[menu.key].map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={closeAllMenus}
                            className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-slate-50"
                          >
                            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200/80 bg-slate-50 text-slate-600">
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                              <p className="text-[11px] text-slate-500">{item.desc}</p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right: Authenticated User Menu OR Guest Sign In / Get Started */}
          <div className="flex shrink-0 items-center gap-2">
            {isAuthenticated && user ? (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to={dashboardPath}
                  onClick={closeAllMenus}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>{user.role === 'student' ? 'My Learning' : 'Dashboard'}</span>
                </Link>

                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      setUserMenuOpen((prev) => !prev);
                    }}
                    aria-expanded={userMenuOpen}
                    aria-label="Account menu"
                    className="flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white py-1 pl-1.5 pr-2.5 text-left transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                  >
                    <img
                      src={avatarSrc}
                      alt={user.name}
                      className="h-7 w-7 rounded-full border border-slate-200 bg-slate-100 object-cover"
                    />
                    <div className="hidden max-w-28 xl:block">
                      <p className="truncate text-xs font-semibold text-slate-900 leading-tight">
                        {user.name}
                      </p>
                      <p className="truncate text-[10px] capitalize text-slate-500 leading-tight">
                        {user.title || user.role}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                        userMenuOpen ? 'rotate-180 text-slate-700' : ''
                      }`}
                    />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                      <div className="border-b border-slate-100 px-2.5 py-2">
                        <p className="truncate text-xs font-semibold text-slate-900">{user.name}</p>
                        <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                      </div>

                      <div className="py-1">
                        <Link
                          to={dashboardPath}
                          onClick={closeAllMenus}
                          className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-slate-400" />
                          <span>{user.role === 'student' ? 'My Learning' : 'Dashboard'}</span>
                        </Link>
                        <Link
                          to={profilePath}
                          onClick={closeAllMenus}
                          className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>Profile</span>
                        </Link>
                        <Link
                          to={settingsPath}
                          onClick={closeAllMenus}
                          className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Settings className="h-3.5 w-3.5 text-slate-400" />
                          <span>Settings</span>
                        </Link>
                      </div>

                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  state={authLinkState}
                  className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  state={authLinkState}
                  className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700 sm:inline-flex"
                >
                  <span>Get started</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 outline-none focus:border-brand-600 focus:bg-white"
              />
            </form>

            <div className="flex flex-col gap-0.5">
              {[
                { label: 'Home', to: '/' },
                { label: 'Courses', to: '/courses' },
                { label: 'Categories', to: '/categories' },
                { label: 'About', to: '/about' },
                { label: 'Resources', to: '/resources' },
                { label: 'Code Playground', to: '/playground' },
                { label: 'Verify Certificate', to: '/verify' },
              ].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={closeAllMenus}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>

            {isAuthenticated && user ? (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2.5 px-1">
                  <img
                    src={avatarSrc}
                    alt={user.name}
                    className="h-9 w-9 rounded-full border border-slate-200 bg-slate-100 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={dashboardPath}
                    onClick={closeAllMenus}
                    className="rounded-lg bg-brand-600 py-2 text-center text-xs font-medium text-white"
                  >
                    {user.role === 'student' ? 'My Learning' : 'Dashboard'}
                  </Link>
                  <Link
                    to={profilePath}
                    onClick={closeAllMenus}
                    className="rounded-lg border border-slate-200 py-2 text-center text-xs font-medium text-slate-700"
                  >
                    Profile
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-medium text-red-600 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </div>
            ) : (
              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <Link
                  to="/login"
                  state={authLinkState}
                  onClick={closeAllMenus}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-xs font-medium text-slate-700"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  state={authLinkState}
                  onClick={closeAllMenus}
                  className="flex-1 rounded-lg bg-brand-600 py-2 text-center text-xs font-medium text-white"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Soft Email Verification Banner */}
      <EmailVerificationBanner constrained />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}