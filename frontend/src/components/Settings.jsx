import { useRef, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  UserCog,
} from 'lucide-react';

export default function Settings({
  theme,
  onToggleTheme,
  settings,
  onUpdateSettings,
  totalStudentCount,
  dbStatus,
  onRefreshStudents,
  onExportAllCsv,
  onImportCsv,
  onRestoreSampleData,
  onClearAllStudents,
}) {
  const [adminName, setAdminName] = useState(settings.adminName);
  const [adminRole, setAdminRole] = useState(settings.adminRole);
  const [institutionName, setInstitutionName] = useState(settings.institutionName);
  const [pageSize, setPageSize] = useState(settings.pageSize || 6);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const fileInputRef = useRef(null);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onUpdateSettings({
      adminName: adminName.trim() || 'Aarav Mehta',
      adminRole: adminRole.trim() || 'Academic Registrar',
      institutionName:
        institutionName.trim() || 'EduManage Institute of Technology',
      pageSize: Number(pageSize) || 6,
    });
  };

  const handleCsvSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) onImportCsv(file);
    e.target.value = '';
  };

  const runAction = async (key, fn) => {
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Appearance & Theme
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Switch between clean daylight mode and high-contrast dark mode. Saved locally.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                Switch to Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-600" />
                Switch to Dark Mode
              </>
            )}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <UserCog className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Institution & Registrar Profile
          </h2>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-admin-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Registrar Name
            </label>
            <input
              id="settings-admin-name"
              type="text"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="settings-admin-role"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Role Title
            </label>
            <input
              id="settings-admin-role"
              type="text"
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="settings-institution"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Institution Name
            </label>
            <input
              id="settings-institution"
              type="text"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="settings-pagesize"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Students Per Page
            </label>
            <select
              id="settings-pagesize"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value={5}>5 rows per page</option>
              <option value={6}>6 rows per page</option>
              <option value={10}>10 rows per page</option>
              <option value={15}>15 rows per page</option>
            </select>
          </div>

          <div className="flex justify-end pt-1 sm:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-indigo-500 hover:to-violet-500 transition-all cursor-pointer"
            >
              <Check className="h-4 w-4" />
              Save Preferences
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Database className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                MySQL Database & Data Management
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Currently storing {totalStudentCount} student{' '}
                {totalStudentCount === 1 ? 'record' : 'records'} in{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] dark:bg-slate-800">
                  {dbStatus.name || 'student_management_fullstack'}.students
                </code>
                {dbStatus.latencyMs !== undefined && ` (${dbStatus.latencyMs}ms)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                dbStatus.connected
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  dbStatus.connected ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              {dbStatus.connected ? 'MySQL Connected' : 'API Disconnected'}
            </span>
            {onRefreshStudents && (
              <button
                type="button"
                disabled={busyAction !== ''}
                onClick={() => runAction('sync', onRefreshStudents)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${busyAction === 'sync' ? 'animate-spin' : ''}`} />
                Sync
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={totalStudentCount === 0 || busyAction !== ''}
            onClick={() => runAction('export', onExportAllCsv)}
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {busyAction === 'export' ? 'Exporting CSV...' : 'Export All to CSV'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Download full spreadsheet backup from MySQL
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvSelect}
              className="hidden"
            />
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Import Students CSV
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bulk insert into MySQL while skipping duplicates
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={busyAction !== ''}
            onClick={() => runAction('seed', onRestoreSampleData)}
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {busyAction === 'seed' ? 'Seeding Sample Data...' : 'Restore Sample Dataset'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Insert missing sample student profiles into MySQL
              </p>
            </div>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              disabled={totalStudentCount === 0 || busyAction !== ''}
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4 text-left hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/25 dark:bg-rose-500/5 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                  Clear All Records
                </p>
                <p className="text-xs text-rose-600/80 dark:text-rose-400/80">
                  Remove every student from MySQL database
                </p>
              </div>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-500/10">
              <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Delete all {totalStudentCount} records?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyAction === 'clear'}
                  onClick={async () => {
                    await runAction('clear', onClearAllStudents);
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                >
                  {busyAction === 'clear' ? 'Clearing...' : 'Confirm'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
