import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Menu,
  Moon,
  Plus,
  Sun,
  UserPlus,
} from 'lucide-react';
import SearchBar from './SearchBar';
import { formatDate, getInitials } from '../utils/validation';

const TAB_TITLES = {
  dashboard: {
    title: 'Dashboard Overview',
    subtitle: 'Live MySQL enrollment metrics and recent student activity',
  },
  students: {
    title: 'Student Directory',
    subtitle: 'Server-side search, multi-filter, CRUD, and MySQL persistence',
  },
  settings: {
    title: 'Workspace Settings',
    subtitle: 'Manage preferences, CSV backups, and MySQL database tools',
  },
};

export default function Navbar({
  activeTab,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  onNavigateToStudents,
  onAddStudent,
  theme,
  onToggleTheme,
  settings,
  recentStudents,
  onViewStudent,
  dbConnected,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifCleared, setNotifCleared] = useState(false);
  const notifRef = useRef(null);

  const meta = TAB_TITLES[activeTab] || TAB_TITLES.dashboard;
  const adminInitials = getInitials(settings.adminName);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleGlobalSearch = (val) => {
    onSearchChange(val);
    if (val.trim() && activeTab !== 'students') {
      onNavigateToStudents();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="font-display truncate text-base font-bold text-slate-900 sm:text-lg dark:text-white">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden w-64 lg:block xl:w-80">
            <SearchBar
              inputId="navbar-global-search"
              value={searchQuery}
              onChange={handleGlobalSearch}
              placeholder="Quick search students..."
            />
          </div>

          <span
            title={dbConnected ? 'Connected to MySQL via Express API' : 'Backend API Disconnected'}
            className={`hidden xl:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              dbConnected
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                dbConnected ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            {dbConnected ? 'MySQL Live' : 'Offline'}
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4.5 w-4.5 text-amber-400" />
            ) : (
              <Moon className="h-4.5 w-4.5" />
            )}
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setNotifCleared(true);
              }}
              aria-label="View notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Bell className="h-4.5 w-4.5" />
              {!notifCleared && recentStudents.length > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white dark:ring-slate-800" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Recent Activity
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {recentStudents.length} latest
                  </span>
                </div>
                <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
                  {recentStudents.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No recent student activity yet.
                    </p>
                  ) : (
                    recentStudents.slice(0, 4).map((student) => (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onViewStudent(student);
                        }}
                        className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                          <UserPlus className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {student.fullName}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            Enrolled in {student.department}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {formatDate(student.enrollmentDate)}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2.5 text-sm font-medium text-white shadow-sm shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Student</span>
          </button>

          <div
            title={`${settings.adminName} (${settings.adminRole})`}
            className="hidden sm:flex items-center gap-2.5 border-l border-slate-200 pl-1 dark:border-slate-800"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-700 text-xs font-bold text-white dark:from-indigo-500 dark:to-violet-600">
              {adminInitials}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
