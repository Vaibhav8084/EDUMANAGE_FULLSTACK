import { ArrowUpDown, RotateCcw } from 'lucide-react';
import {
  DEPARTMENTS,
  SEMESTERS,
  STUDENT_STATUSES,
} from '../data/constants';

export default function FilterPanel({
  departmentFilter,
  onDepartmentChange,
  availableDepartments = DEPARTMENTS,
  statusFilter,
  onStatusChange,
  semesterFilter,
  onSemesterChange,
  sortBy,
  onSortChange,
  hasActiveFilters,
  onResetFilters,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="min-w-[160px] flex-1 sm:flex-none">
        <label htmlFor="filter-department" className="sr-only">
          Filter by department
        </label>
        <select
          id="filter-department"
          value={departmentFilter}
          onChange={(e) => onDepartmentChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          <option value="all">All Departments</option>
          {availableDepartments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[130px] flex-1 sm:flex-none">
        <label htmlFor="filter-status" className="sr-only">
          Filter by status
        </label>
        <select
          id="filter-status"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          <option value="all">All Statuses</option>
          {STUDENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-[135px] flex-1 sm:flex-none">
        <label htmlFor="filter-semester" className="sr-only">
          Filter by semester
        </label>
        <select
          id="filter-semester"
          value={semesterFilter}
          onChange={(e) => onSemesterChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          <option value="all">All Semesters</option>
          {SEMESTERS.map((sem) => (
            <option key={sem} value={sem}>
              {sem}
            </option>
          ))}
        </select>
      </div>

      <div className="relative min-w-[175px] flex-1 sm:flex-none">
        <label htmlFor="sort-students" className="sr-only">
          Sort students
        </label>
        <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <select
          id="sort-students"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          <option value="date-desc">Enrollment: Newest first</option>
          <option value="date-asc">Enrollment: Oldest first</option>
          <option value="name-asc">Name: A to Z</option>
          <option value="name-desc">Name: Z to A</option>
          <option value="id-asc">Reg ID: Ascending</option>
          <option value="id-desc">Reg ID: Descending</option>
        </select>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      )}
    </div>
  );
}
