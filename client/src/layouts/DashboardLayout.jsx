import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  BookOpen,
  Link2,
  CalendarCheck,
  History,
  Megaphone,
  MessageSquareLock,
  UserCircle,
  ClipboardList,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ROLES } from '../utils/constants';

const NAV_BY_ROLE = {
  [ROLES.ADMIN]: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/faculty', label: 'Faculty', icon: UserCheck },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/subjects', label: 'Subjects', icon: BookOpen },
    { to: '/admin/assignments', label: 'Assignments', icon: Link2 },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardList },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/admin/feedback', label: 'Feedback', icon: MessageSquareLock },
  ],
  [ROLES.FACULTY]: [
    { to: '/faculty/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/faculty/subjects', label: 'My Subjects', icon: BookOpen },
    { to: '/faculty/classes', label: 'My Classes', icon: Users },
    { to: '/faculty/attendance', label: 'Mark Attendance', icon: CalendarCheck },
    { to: '/faculty/attendance-history', label: 'History & Edit', icon: History },
    { to: '/faculty/announcements', label: 'Announcements', icon: Megaphone },
  ],
  [ROLES.STUDENT]: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle },
    { to: '/student/attendance', label: 'My Attendance', icon: CalendarCheck },
    { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/student/feedback', label: 'Anonymous Feedback', icon: MessageSquareLock },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-border px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-bold tracking-tight text-ink">
            SmartCampus
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-accent-gold">
            {user?.role} Portal
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-ink-muted hover:bg-primary/5 hover:text-primary dark:hover:bg-primary/15 dark:hover:text-rose-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-primary dark:text-rose-300'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom account links */}
      <div className="border-t border-border p-3 space-y-1">
        <NavLink
          to="/change-password"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-rose-200'
                : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
            }`
          }
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          <span>Change Password</span>
        </NavLink>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-muted">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-border bg-surface shadow-xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-ink-muted hover:bg-surface-muted lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-ink">
                Welcome back, {user?.name?.split(' ')[0] || 'User'}
              </p>
              <p className="text-xs text-ink-muted">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-bg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
              aria-label="Toggle theme"
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-accent-gold" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-bg px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-semibold text-ink">{user?.name}</p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-primary dark:text-rose-300">
                  {user?.role}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
