import { ArrowDown, ArrowUp, Edit2, Eye, Trash2 } from 'lucide-react';
import { STATUS_STYLES } from '../data/constants';
import { formatDate, getAvatarGradient, getInitials } from '../utils/validation';

function SortHeader({ label, ascKey, descKey, sortBy, onSortChange }) {
  const isAsc = sortBy === ascKey;
  const isDesc = sortBy === descKey;

  const handleClick = () => {
    if (isAsc) {
      onSortChange(descKey);
    } else {
      onSortChange(ascKey);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-1 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 cursor-pointer"
    >
      <span>{label}</span>
      {isAsc && <ArrowUp className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />}
      {isDesc && <ArrowDown className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />}
    </button>
  );
}

export default function StudentTable({
  students,
  sortBy,
  onSortChange,
  onView,
  onEdit,
  onDelete,
}) {
  return (
    <>
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/50">
              <th className="px-4 py-3.5">
                <SortHeader
                  label="Student"
                  ascKey="name-asc"
                  descKey="name-desc"
                  sortBy={sortBy}
                  onSortChange={onSortChange}
                />
              </th>
              <th className="px-4 py-3.5">
                <SortHeader
                  label="Reg ID"
                  ascKey="id-asc"
                  descKey="id-desc"
                  sortBy={sortBy}
                  onSortChange={onSortChange}
                />
              </th>
              <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Email
              </th>
              <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Department & Course
              </th>
              <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Semester
              </th>
              <th className="px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Status
              </th>
              <th className="px-4 py-3.5">
                <SortHeader
                  label="Enrolled"
                  ascKey="date-asc"
                  descKey="date-desc"
                  sortBy={sortBy}
                  onSortChange={onSortChange}
                />
              </th>
              <th className="px-4 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.map((student) => (
              <tr
                key={student.id}
                onClick={() => onView(student)}
                className="group hover:bg-indigo-50/35 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
              >
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${getAvatarGradient(
                        student.fullName
                      )} text-xs font-bold text-white shadow-xs`}
                    >
                      {getInitials(student.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400 transition-colors">
                          {student.fullName}
                        </span>
                        {student.isSample && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Sample
                          </span>
                        )}
                      </div>
                      <span className="block text-xs text-slate-400">
                        {student.academicYear || '—'}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap">
                  <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {student.registrationId}
                  </span>
                </td>

                <td className="px-4 py-3.5">
                  <span className="block max-w-[180px] truncate text-xs text-slate-600 dark:text-slate-300">
                    {student.email}
                  </span>
                </td>

                <td className="px-4 py-3.5">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {student.department}
                  </p>
                  <p className="max-w-[190px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {student.course}
                  </p>
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                  {student.semester || '—'}
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      STATUS_STYLES[student.status] || STATUS_STYLES.Active
                    }`}
                  >
                    {student.status}
                  </span>
                </td>

                <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                  {formatDate(student.enrollmentDate)}
                </td>

                <td
                  className="px-4 py-3.5 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onView(student)}
                      aria-label={`View ${student.fullName}`}
                      title="View details"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(student)}
                      aria-label={`Edit ${student.fullName}`}
                      title="Edit student"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600 dark:text-slate-400 dark:hover:bg-amber-500/15 dark:hover:text-amber-400 transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(student)}
                      aria-label={`Delete ${student.fullName}`}
                      title="Delete student"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {students.map((student) => (
          <div
            key={student.id}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onView(student)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${getAvatarGradient(
                    student.fullName
                  )} text-xs font-bold text-white`}
                >
                  {getInitials(student.fullName)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {student.fullName}
                    </h4>
                    {student.isSample && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Sample
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {student.registrationId}
                  </p>
                </div>
              </button>

              <span
                className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  STATUS_STYLES[student.status] || STATUS_STYLES.Active
                }`}
              >
                {student.status}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  Department
                </p>
                <p className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {student.department}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  Semester
                </p>
                <p className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {student.semester || '—'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  Course & Email
                </p>
                <p className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {student.course}
                </p>
                <p className="truncate text-slate-500 dark:text-slate-400">
                  {student.email}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-400">
                Enrolled {formatDate(student.enrollmentDate)}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onView(student)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(student)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(student)}
                  aria-label={`Delete ${student.fullName}`}
                  className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
