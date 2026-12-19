import { useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Plus,
  SearchX,
  Upload,
  Users,
} from 'lucide-react';
import SearchBar from './SearchBar';
import FilterPanel from './FilterPanel';
import StudentTable from './StudentTable';
import EmptyState from './EmptyState';

function getVisiblePages(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);
  return pages;
}

export default function StudentList({
  students,
  pagination,
  totalDirectoryCount,
  availableDepartments,
  isFetching,
  searchQuery,
  onSearchChange,
  departmentFilter,
  onDepartmentChange,
  statusFilter,
  onStatusChange,
  semesterFilter,
  onSemesterChange,
  sortBy,
  onSortChange,
  onPageChange,
  onResetFilters,
  onAddStudent,
  onViewStudent,
  onEditStudent,
  onDeleteStudent,
  onImportCsv,
  onExportFilteredCsv,
}) {
  const fileInputRef = useRef(null);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    departmentFilter !== 'all' ||
    statusFilter !== 'all' ||
    semesterFilter !== 'all';

  const currentPage = pagination?.page || 1;
  const totalPages = Math.max(1, pagination?.totalPages || 1);
  const totalMatches = pagination?.total ?? students.length;
  const limit = pagination?.limit || students.length || 6;

  const startIndex = totalMatches === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endIndex = Math.min(currentPage * limit, totalMatches);
  const visiblePages = getVisiblePages(currentPage, totalPages);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportCsv(file);
    }
    event.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Registered Students
            </h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              {totalMatches} of {totalDirectoryCount}
            </span>
            {isFetching && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Syncing
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import CSV
            </button>
            <button
              type="button"
              disabled={totalMatches === 0}
              onClick={onExportFilteredCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onAddStudent}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:from-indigo-500 hover:to-violet-500 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Register Student
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-1 lg:flex-row lg:items-center lg:justify-between">
          <SearchBar
            inputId="directory-search"
            value={searchQuery}
            onChange={onSearchChange}
            className="w-full lg:max-w-sm"
          />
          <FilterPanel
            departmentFilter={departmentFilter}
            onDepartmentChange={onDepartmentChange}
            availableDepartments={availableDepartments}
            statusFilter={statusFilter}
            onStatusChange={onStatusChange}
            semesterFilter={semesterFilter}
            onSemesterChange={onSemesterChange}
            sortBy={sortBy}
            onSortChange={onSortChange}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={onResetFilters}
          />
        </div>
      </div>

      {totalDirectoryCount === 0 && !isFetching ? (
        <EmptyState
          icon={Users}
          title="No student records found"
          description="Your MySQL student directory is currently empty. Add your first student to start managing academic records."
          actionLabel="Register Student"
          onAction={onAddStudent}
        />
      ) : students.length === 0 && !isFetching ? (
        <EmptyState
          icon={SearchX}
          title="No matching students"
          description="No MySQL records matched your active search query or filters. Try adjusting or resetting your filters."
          actionLabel="Reset Filters"
          onAction={onResetFilters}
          secondaryLabel="Add New Student"
          onSecondaryAction={onAddStudent}
        />
      ) : (
        <>
          <StudentTable
            students={students}
            sortBy={sortBy}
            onSortChange={onSortChange}
            onView={onViewStudent}
            onEdit={onEditStudent}
            onDelete={onDeleteStudent}
          />

          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <p>
              Showing{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {startIndex}–{endIndex}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {totalMatches}
              </span>{' '}
              students
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1 || isFetching}
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>

              {visiblePages.map((pageItem) =>
                typeof pageItem === 'string' ? (
                  <span key={pageItem} className="px-1.5 text-slate-400">
                    ...
                  </span>
                ) : (
                  <button
                    key={pageItem}
                    type="button"
                    disabled={isFetching}
                    onClick={() => onPageChange(pageItem)}
                    aria-current={pageItem === currentPage ? 'page' : undefined}
                    className={`h-8 min-w-8 rounded-lg px-2 font-semibold transition-colors cursor-pointer ${
                      pageItem === currentPage
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pageItem}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={currentPage >= totalPages || isFetching}
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                aria-label="Next page"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
