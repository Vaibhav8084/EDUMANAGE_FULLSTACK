import {
  ArrowRight,
  Building2,
  CalendarClock,
  GraduationCap,
  Plus,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import StatCard from './StatCard';
import EmptyState from './EmptyState';
import { DEPARTMENTS, STATUS_STYLES } from '../data/constants';
import {
  formatDate,
  getAvatarGradient,
  getInitials,
} from '../utils/validation';

export default function Dashboard({
  stats,
  onAddStudent,
  onViewStudent,
  onNavigateToStudents,
  onFilterByDepartment,
  settings,
}) {
  const totalStudents = stats?.totalStudents || 0;
  const activeStudents = stats?.activeStudents || 0;
  const inactiveStudents = stats?.inactiveStudents || 0;
  const graduatedStudents = stats?.graduatedStudents || 0;
  const recentlyRegistered = stats?.recentStudentsCount || 0;
  const customStudentsCount = stats?.customStudentsCount || 0;
  const activeDepartmentsCount = stats?.activeDepartmentsCount || 0;
  const recentList = stats?.recentStudents || [];

  const deptCountMap = new Map(
    (stats?.departmentCounts || []).map((item) => [item.department, item.count])
  );
  const allDeptNames = Array.from(
    new Set([...DEPARTMENTS, ...deptCountMap.keys()])
  );

  const departmentStats = allDeptNames
    .map((dept) => {
      const count = deptCountMap.get(dept) || 0;
      const percentage = totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
      return { name: dept, count, percentage };
    })
    .sort((a, b) => b.count - a.count);

  const activeRate =
    totalStudents > 0 ? Math.round((activeStudents / totalStudents) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-6 text-white shadow-md shadow-indigo-500/15 dark:border-indigo-500/20">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-50 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{settings.institutionName}</span>
            </div>
            <h2 className="font-display mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Welcome back, {settings.adminName.split(' ')[0]}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-indigo-100/90">
              {totalStudents === 0
                ? 'Your MySQL student directory is empty. Register your first student or restore sample data from Settings.'
                : `Managing ${totalStudents} student ${
                    totalStudents === 1 ? 'record' : 'records'
                  } in MySQL across ${activeDepartmentsCount} active ${
                    activeDepartmentsCount === 1 ? 'department' : 'departments'
                  }.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onAddStudent}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Quick Add Student
            </button>
            <button
              type="button"
              onClick={onNavigateToStudents}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              <span>Directory</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-violet-400/20 blur-2xl" />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Students"
          value={totalStudents}
          badge={customStudentsCount > 0 ? `${customStudentsCount} custom` : undefined}
          subtitle="Persisted in MySQL database"
          icon={Users}
          accentClass="from-indigo-500 to-violet-600"
          onClick={onNavigateToStudents}
        />
        <StatCard
          title="Active Students"
          value={activeStudents}
          badge={`${activeRate}%`}
          subtitle="Currently pursuing coursework"
          icon={UserCheck}
          accentClass="from-emerald-500 to-teal-600"
          onClick={onNavigateToStudents}
        />
        <StatCard
          title="Recently Registered"
          value={recentlyRegistered}
          subtitle="Enrolled within last 30 days"
          icon={CalendarClock}
          accentClass="from-sky-500 to-indigo-600"
          onClick={onNavigateToStudents}
        />
        <StatCard
          title="Departments"
          value={activeDepartmentsCount}
          subtitle={`Out of ${allDeptNames.length} academic faculties`}
          icon={Building2}
          accentClass="from-violet-500 to-purple-600"
        />
      </section>

      {totalStudents === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students registered yet"
          description="Get started by registering a new student or importing a CSV roster from Settings."
          actionLabel="Register First Student"
          onAction={onAddStudent}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Recent Registrations
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest enrolled students — click any row to inspect profile
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateToStudents}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10 transition-colors cursor-pointer"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {recentList.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => onViewStudent(student)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-3 text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${getAvatarGradient(
                        student.fullName
                      )} text-xs font-bold text-white shadow-xs`}
                    >
                      {getInitials(student.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {student.fullName}
                        </p>
                        {student.isSample ? (
                          <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Sample
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                            Added
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {student.registrationId} · {student.department}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_STYLES[student.status] || STATUS_STYLES.Active
                      }`}
                    >
                      {student.status}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatDate(student.enrollmentDate)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Department Distribution
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click a department to filter the student directory
                </p>
              </div>

              <div className="mt-4 space-y-3.5">
                {departmentStats.map((dept) => (
                  <button
                    key={dept.name}
                    type="button"
                    onClick={() => onFilterByDepartment(dept.name)}
                    className="group block w-full text-left cursor-pointer"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 group-hover:text-indigo-600 dark:text-slate-300 dark:group-hover:text-indigo-400 transition-colors">
                        {dept.name}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {dept.count}{' '}
                        <span className="font-normal text-slate-400">
                          ({dept.percentage}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 group-hover:from-indigo-600 group-hover:to-violet-600"
                        style={{ width: `${dept.percentage}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-center">
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {activeStudents}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Active
                </p>
              </div>
              <div className="border-x border-slate-200 text-center dark:border-slate-700">
                <p className="text-lg font-bold text-amber-600 dark:text-amber-400">
                  {inactiveStudents}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Inactive
                </p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                  {graduatedStudents}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Graduated
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
