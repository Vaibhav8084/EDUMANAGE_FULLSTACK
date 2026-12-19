import { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import StudentList from './components/StudentList';
import StudentForm from './components/StudentForm';
import StudentDetails from './components/StudentDetails';
import DeleteConfirmationModal from './components/DeleteConfirmationModal';
import Settings from './components/Settings';
import Toast from './components/Toast';
import { DEPARTMENTS } from './data/constants';
import {
  bulkImportStudentsApi,
  checkApiHealth,
  clearAllStudentsApi,
  createStudentApi,
  deleteStudentApi,
  fetchAllMatchingStudents,
  fetchStudents,
  fetchStudentStats,
  seedSampleStudentsApi,
  updateStudentApi,
} from './utils/api';
import { exportStudentsToCsv, parseStudentsFromCsv } from './utils/csv';
import {
  loadSettings,
  loadTheme,
  saveSettings,
  saveTheme,
} from './utils/storage';

const INITIAL_STATS = {
  totalStudents: 0,
  activeStudents: 0,
  inactiveStudents: 0,
  graduatedStudents: 0,
  customStudentsCount: 0,
  recentStudentsCount: 0,
  activeDepartmentsCount: 0,
  departmentCounts: [],
  recentStudents: [],
};

export default function App() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 6,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [stats, setStats] = useState(INITIAL_STATS);
  const [dbStatus, setDbStatus] = useState({
    connected: false,
    name: 'student_management_fullstack',
    latencyMs: undefined,
  });

  const [initialLoading, setInitialLoading] = useState(true);
  const [isFetchingList, setIsFetchingList] = useState(false);
  const [apiError, setApiError] = useState('');

  const [theme, setTheme] = useState(() => loadTheme());
  const [settings, setSettings] = useState(() => loadSettings());

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Server-driven search, filter, sort, and pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & drawers
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [deletingStudent, setDeletingStudent] = useState(null);

  // Toast queue
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounce search input before sending API queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const refreshSummary = useCallback(async () => {
    const [healthRes, statsRes] = await Promise.all([
      checkApiHealth(),
      fetchStudentStats(),
    ]);
    const db = healthRes?.data?.database;
    setDbStatus({
      connected: db?.status === 'CONNECTED',
      name: db?.name || 'student_management_fullstack',
      latencyMs: db?.latencyMs,
    });
    setStats(statsRes);
    setApiError('');
  }, []);

  const loadDirectory = useCallback(
    async ({ signal } = {}) => {
      setIsFetchingList(true);
      try {
        const listRes = await fetchStudents({
          page: currentPage,
          limit: settings.pageSize || 6,
          search: debouncedSearch,
          department: departmentFilter,
          status: statusFilter,
          semester: semesterFilter,
          sortBy,
          signal,
        });
        setStudents(listRes.students);
        setPagination(listRes.pagination);
        if (listRes.pagination?.page && listRes.pagination.page !== currentPage) {
          setCurrentPage(listRes.pagination.page);
        }
        setApiError('');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setApiError(
          err?.message || 'Unable to connect to the backend Express/MySQL API.'
        );
        setDbStatus((prev) => ({ ...prev, connected: false }));
      } finally {
        setIsFetchingList(false);
      }
    },
    [
      currentPage,
      settings.pageSize,
      debouncedSearch,
      departmentFilter,
      statusFilter,
      semesterFilter,
      sortBy,
    ]
  );

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([refreshSummary(), loadDirectory()]);
    } catch (err) {
      setDbStatus((prev) => ({ ...prev, connected: false }));
      setApiError(
        err?.message || 'Unable to connect to the backend Express/MySQL API.'
      );
    } finally {
      setInitialLoading(false);
    }
  }, [refreshSummary, loadDirectory]);

  // Initial health + stats load
  useEffect(() => {
    let active = true;
    Promise.all([checkApiHealth(), fetchStudentStats()])
      .then(([healthRes, statsRes]) => {
        if (!active) return;
        const db = healthRes?.data?.database;
        setDbStatus({
          connected: db?.status === 'CONNECTED',
          name: db?.name || 'student_management_fullstack',
          latencyMs: db?.latencyMs,
        });
        setStats(statsRes);
        setApiError('');
      })
      .catch((err) => {
        if (!active) return;
        setDbStatus((prev) => ({ ...prev, connected: false }));
        setApiError(
          err?.message || 'Unable to connect to the backend Express/MySQL API.'
        );
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Fetch paginated/searched directory whenever query params change
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setIsFetchingList(true);
        return fetchStudents({
          page: currentPage,
          limit: settings.pageSize || 6,
          search: debouncedSearch,
          department: departmentFilter,
          status: statusFilter,
          semester: semesterFilter,
          sortBy,
          signal: controller.signal,
        });
      })
      .then((listRes) => {
        if (!active || !listRes) return;
        setStudents(listRes.students);
        setPagination(listRes.pagination);
        if (listRes.pagination?.page && listRes.pagination.page !== currentPage) {
          setCurrentPage(listRes.pagination.page);
        }
        setApiError('');
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setApiError(
          err?.message || 'Unable to connect to the backend Express/MySQL API.'
        );
        setDbStatus((prev) => ({ ...prev, connected: false }));
      })
      .finally(() => {
        if (active) setIsFetchingList(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    currentPage,
    settings.pageSize,
    debouncedSearch,
    departmentFilter,
    statusFilter,
    semesterFilter,
    sortBy,
  ]);

  // Apply & persist theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist workspace preferences
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const availableDepartments = useMemo(() => {
    const fromStats = (stats.departmentCounts || []).map((d) => d.department);
    return Array.from(new Set([...DEPARTMENTS, ...fromStats]));
  }, [stats.departmentCounts]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleDepartmentChange = (value) => {
    setDepartmentFilter(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleSemesterChange = (value) => {
    setSemesterFilter(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setDepartmentFilter('all');
    setStatusFilter('all');
    setSemesterFilter('all');
    setSortBy('date-desc');
    setCurrentPage(1);
  };

  const handleFilterByDepartment = (departmentName) => {
    setDepartmentFilter(departmentName);
    setCurrentPage(1);
    setActiveTab('students');
  };

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEditModal = (student) => {
    setViewingStudent(null);
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleFormSubmit = async (cleanedData) => {
    try {
      if (editingStudent) {
        const updated = await updateStudentApi(editingStudent.id, cleanedData);
        setFormOpen(false);
        setEditingStudent(null);
        await refreshAll();
        showToast(
          'success',
          'Student Updated',
          `${updated.fullName} (${updated.registrationId}) updated in MySQL.`
        );
      } else {
        const created = await createStudentApi(cleanedData);
        setFormOpen(false);
        setCurrentPage(1);
        await refreshAll();
        showToast(
          'success',
          'Student Registered',
          `${created.fullName} (${created.registrationId}) saved to MySQL.`
        );
      }
    } catch (err) {
      showToast('error', 'Save Failed', err?.message || 'Could not save student.');
      throw err;
    }
  };

  const handleConfirmDelete = async (studentId) => {
    const target =
      students.find((s) => s.id === studentId) ||
      stats.recentStudents.find((s) => s.id === studentId) ||
      viewingStudent;

    try {
      await deleteStudentApi(studentId);
      setDeletingStudent(null);
      if (viewingStudent?.id === studentId) {
        setViewingStudent(null);
      }
      await refreshAll();
      if (target) {
        showToast(
          'info',
          'Student Removed',
          `${target.fullName} (${target.registrationId}) was deleted from MySQL.`
        );
      }
    } catch (err) {
      setDeletingStudent(null);
      showToast('error', 'Delete Failed', err?.message || 'Could not delete student.');
    }
  };

  const handleImportCsv = (file) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = String(event.target?.result || '');
      const { imported, skipped, error } = parseStudentsFromCsv(text);
      if (error) {
        showToast('error', 'Import Failed', error);
        return;
      }
      if (imported.length === 0) {
        showToast(
          'info',
          'No New Records Imported',
          skipped > 0
            ? `Skipped ${skipped} row(s) due to missing required fields or duplicate IDs/emails.`
            : 'No valid student rows found in the CSV file.'
        );
        return;
      }

      try {
        const result = await bulkImportStudentsApi(imported);
        const totalSkipped = skipped + (result.skippedCount || 0);
        await refreshAll();
        showToast(
          result.insertedCount > 0 ? 'success' : 'info',
          'CSV Import Complete',
          `Imported ${result.insertedCount} student(s) into MySQL${
            totalSkipped > 0 ? ` (${totalSkipped} duplicate or invalid rows skipped)` : ''
          }.`
        );
      } catch (err) {
        showToast('error', 'CSV Import Failed', err?.message || 'Bulk import failed.');
      }
    };
    reader.onerror = () => {
      showToast('error', 'Import Failed', 'Unable to read the selected CSV file.');
    };
    reader.readAsText(file);
  };

  const handleExportFilteredCsv = async () => {
    try {
      const matchingRows = await fetchAllMatchingStudents({
        search: debouncedSearch,
        department: departmentFilter,
        status: statusFilter,
        semester: semesterFilter,
        sortBy,
      });
      exportStudentsToCsv(matchingRows);
      showToast(
        'success',
        'CSV Exported',
        `Downloaded ${matchingRows.length} student record(s) from MySQL.`
      );
    } catch (err) {
      showToast('error', 'Export Failed', err?.message || 'Could not export records.');
    }
  };

  const handleExportAllCsv = async () => {
    try {
      const allRows = await fetchAllMatchingStudents({ sortBy: 'date-desc' });
      exportStudentsToCsv(allRows);
      showToast(
        'success',
        'Full Backup Exported',
        `Downloaded all ${allRows.length} student record(s) from MySQL.`
      );
    } catch (err) {
      showToast('error', 'Export Failed', err?.message || 'Could not export records.');
    }
  };

  const handleUpdateSettings = (nextSettings) => {
    setSettings(nextSettings);
    setCurrentPage(1);
    showToast('success', 'Preferences Saved', 'Workspace settings have been updated.');
  };

  const handleRestoreSampleData = async () => {
    try {
      const res = await seedSampleStudentsApi();
      await refreshAll();
      showToast(
        'success',
        'Sample Data Synced',
        res?.message || 'Sample dataset synced with MySQL.'
      );
    } catch (err) {
      showToast('error', 'Seed Failed', err?.message || 'Could not seed sample records.');
    }
  };

  const handleClearAllStudents = async () => {
    try {
      const res = await clearAllStudentsApi();
      setCurrentPage(1);
      await refreshAll();
      showToast(
        'info',
        'Directory Cleared',
        res?.message || 'All student records removed from MySQL.'
      );
    } catch (err) {
      showToast('error', 'Clear Failed', err?.message || 'Could not clear records.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        studentCount={stats.totalStudents}
        institutionName={settings.institutionName}
        dbConnected={dbStatus.connected}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onNavigateToStudents={() => setActiveTab('students')}
          onAddStudent={handleOpenAddModal}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          settings={settings}
          recentStudents={stats.recentStudents}
          onViewStudent={(student) => setViewingStudent(student)}
          dbConnected={dbStatus.connected}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            {apiError && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <span>
                  <strong>Backend Connection Issue:</strong> {apiError}
                </span>
                <button
                  type="button"
                  onClick={refreshAll}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                >
                  Retry Connection
                </button>
              </div>
            )}

            {initialLoading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Connecting to Express API & MySQL...
                </p>
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <Dashboard
                    stats={stats}
                    onAddStudent={handleOpenAddModal}
                    onViewStudent={(student) => setViewingStudent(student)}
                    onNavigateToStudents={() => setActiveTab('students')}
                    onFilterByDepartment={handleFilterByDepartment}
                    settings={settings}
                  />
                )}

                {activeTab === 'students' && (
                  <StudentList
                    students={students}
                    pagination={pagination}
                    totalDirectoryCount={stats.totalStudents}
                    availableDepartments={availableDepartments}
                    isFetching={isFetchingList}
                    searchQuery={searchQuery}
                    onSearchChange={handleSearchChange}
                    departmentFilter={departmentFilter}
                    onDepartmentChange={handleDepartmentChange}
                    statusFilter={statusFilter}
                    onStatusChange={handleStatusChange}
                    semesterFilter={semesterFilter}
                    onSemesterChange={handleSemesterChange}
                    sortBy={sortBy}
                    onSortChange={handleSortChange}
                    onPageChange={setCurrentPage}
                    onResetFilters={handleResetFilters}
                    onAddStudent={handleOpenAddModal}
                    onViewStudent={(student) => setViewingStudent(student)}
                    onEditStudent={handleOpenEditModal}
                    onDeleteStudent={(student) => setDeletingStudent(student)}
                    onImportCsv={handleImportCsv}
                    onExportFilteredCsv={handleExportFilteredCsv}
                  />
                )}

                {activeTab === 'settings' && (
                  <Settings
                    theme={theme}
                    onToggleTheme={() =>
                      setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                    }
                    settings={settings}
                    onUpdateSettings={handleUpdateSettings}
                    totalStudentCount={stats.totalStudents}
                    dbStatus={dbStatus}
                    onRefreshStudents={refreshAll}
                    onExportAllCsv={handleExportAllCsv}
                    onImportCsv={handleImportCsv}
                    onRestoreSampleData={handleRestoreSampleData}
                    onClearAllStudents={handleClearAllStudents}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {formOpen && (
        <StudentForm
          key={editingStudent?.id || 'new-student'}
          isOpen={formOpen}
          editingStudent={editingStudent}
          existingStudents={students}
          totalStudentCount={stats.totalStudents}
          onSubmit={handleFormSubmit}
          onClose={() => {
            setFormOpen(false);
            setEditingStudent(null);
          }}
        />
      )}

      <StudentDetails
        student={viewingStudent}
        onClose={() => setViewingStudent(null)}
        onEdit={handleOpenEditModal}
        onDelete={(student) => setDeletingStudent(student)}
      />

      <DeleteConfirmationModal
        student={deletingStudent}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingStudent(null)}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
