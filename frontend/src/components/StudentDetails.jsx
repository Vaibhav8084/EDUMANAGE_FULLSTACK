import { useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Edit2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { STATUS_STYLES } from '../data/constants';
import {
  calculateProfileCompletion,
  formatDate,
  getAvatarGradient,
  getInitials,
} from '../utils/validation';

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-400">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
          {value || '—'}
        </p>
      </div>
    </div>
  );
}

export default function StudentDetails({
  student,
  onClose,
  onEdit,
  onDelete,
}) {
  useEffect(() => {
    if (!student) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const completion = calculateProfileCompletion(student);
  const addressParts = [student.city, student.state, student.country].filter(Boolean);
  const fullAddress = addressParts.length > 0 ? addressParts.join(', ') : 'Not provided';
  const academicTimeline =
    [student.academicYear, student.semester].filter(Boolean).join(' · ') || '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-details-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="relative bg-gradient-to-r from-indigo-600 to-violet-700 px-6 py-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student details"
            className="absolute right-4 top-4 rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${getAvatarGradient(
                student.fullName
              )} text-xl font-bold text-white ring-4 ring-white/25 shadow-lg`}
            >
              {getInitials(student.fullName)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="student-details-title"
                  className="font-display truncate text-xl font-bold"
                >
                  {student.fullName}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    STATUS_STYLES[student.status] || STATUS_STYLES.Active
                  }`}
                >
                  {student.status}
                </span>
                {student.isSample ? (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white">
                    Sample Record
                  </span>
                ) : (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white">
                    MySQL Record
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xs text-indigo-100">
                Registration ID: {student.registrationId}
              </p>
              <p className="mt-0.5 text-xs text-indigo-100/90">
                {student.course} · {student.department}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Profile Completeness
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {completion}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Personal & Contact Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailRow icon={Mail} label="Email Address" value={student.email} />
              <DetailRow icon={Phone} label="Phone Number" value={student.phone} />
              <DetailRow
                icon={Calendar}
                label="Date of Birth"
                value={formatDate(student.dateOfBirth)}
              />
              <DetailRow icon={User} label="Gender" value={student.gender} />
              <div className="sm:col-span-2">
                <DetailRow icon={MapPin} label="Address" value={fullAddress} />
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Academic Information
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailRow
                icon={GraduationCap}
                label="Department"
                value={student.department}
              />
              <DetailRow
                icon={BookOpen}
                label="Course / Degree"
                value={student.course}
              />
              <DetailRow
                icon={Calendar}
                label="Academic Year & Semester"
                value={academicTimeline}
              />
              <DetailRow
                icon={Calendar}
                label="Enrollment Date"
                value={formatDate(student.enrollmentDate)}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onDelete(student)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Delete Student
            </button>
            <button
              type="button"
              onClick={() => onEdit(student)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 hover:from-indigo-500 hover:to-violet-500 transition-all cursor-pointer"
            >
              <Edit2 className="h-4 w-4" />
              Edit Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
