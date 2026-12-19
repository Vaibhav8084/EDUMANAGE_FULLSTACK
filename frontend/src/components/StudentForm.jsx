import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  ACADEMIC_YEARS,
  COURSES_BY_DEPARTMENT,
  DEPARTMENTS,
  GENDERS,
  SEMESTERS,
  STUDENT_STATUSES,
} from '../data/constants';
import {
  calculateProfileCompletion,
  validateStudentForm,
} from '../utils/validation';

function getInitialFormState(editingStudent) {
  if (editingStudent) {
    return {
      fullName: editingStudent.fullName || '',
      registrationId: editingStudent.registrationId || '',
      email: editingStudent.email || '',
      phone: editingStudent.phone || '',
      dateOfBirth: editingStudent.dateOfBirth || '',
      gender: editingStudent.gender || '',
      department: editingStudent.department || '',
      course: editingStudent.course || '',
      academicYear: editingStudent.academicYear || '',
      semester: editingStudent.semester || '',
      enrollmentDate: editingStudent.enrollmentDate || '',
      status: editingStudent.status || 'Active',
      city: editingStudent.city || '',
      state: editingStudent.state || '',
      country: editingStudent.country || '',
    };
  }
  return {
    fullName: '',
    registrationId: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    department: '',
    course: '',
    academicYear: '',
    semester: '',
    enrollmentDate: new Date().toISOString().slice(0, 10),
    status: 'Active',
    city: '',
    state: '',
    country: '',
  };
}

function generateNextRegId(existingStudents, totalStudentCount = 0) {
  const year = new Date().getFullYear();
  const existingSet = new Set(
    existingStudents.map((s) => s.registrationId.trim().toUpperCase())
  );
  let counter = Math.max(existingStudents.length, totalStudentCount) + 101;
  while (existingSet.has(`EDU-${year}-${counter}`)) {
    counter += 1;
  }
  return `EDU-${year}-${counter}`;
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
      {message}
    </p>
  );
}

export default function StudentForm({
  isOpen,
  editingStudent,
  existingStudents,
  totalStudentCount,
  onSubmit,
  onClose,
}) {
  const [formData, setFormData] = useState(() =>
    getInitialFormState(editingStudent)
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(editingStudent);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const departmentOptions =
    formData.department && !DEPARTMENTS.includes(formData.department)
      ? [formData.department, ...DEPARTMENTS]
      : DEPARTMENTS;

  const academicYearOptions =
    formData.academicYear && !ACADEMIC_YEARS.includes(formData.academicYear)
      ? [formData.academicYear, ...ACADEMIC_YEARS]
      : ACADEMIC_YEARS;

  const availableCourses = formData.department
    ? COURSES_BY_DEPARTMENT[formData.department] || []
    : [];

  const courseOptions =
    formData.course && !availableCourses.includes(formData.course)
      ? [formData.course, ...availableCourses]
      : availableCourses;

  const completion = calculateProfileCompletion(formData);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'department') {
        const validCourses = COURSES_BY_DEPARTMENT[value] || [];
        if (!validCourses.includes(prev.course)) {
          next.course = '';
        }
      }
      return next;
    });

    if (errors[field]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  const handleReset = () => {
    setFormData(getInitialFormState(editingStudent));
    setErrors({});
    setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const validationErrors = validateStudentForm(
      formData,
      existingStudents,
      editingStudent?.id || null
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    const cleanedData = {
      ...formData,
      fullName: formData.fullName.trim(),
      registrationId: formData.registrationId.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      country: formData.country.trim(),
    };

    try {
      await onSubmit(cleanedData);
      setFormData(getInitialFormState(null));
      setErrors({});
    } catch (err) {
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setSubmitError(err?.message || 'Unable to save student record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full rounded-xl border px-3.5 py-2.5 text-sm transition-all focus:outline-none focus:ring-3 ${
      errors[field]
        ? 'border-rose-400 bg-rose-50/40 text-slate-900 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-slate-100'
        : 'border-slate-200 bg-white text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-form-title"
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="student-form-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {isEditing ? 'Edit Student Record' : 'Register New Student'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? `Updating MySQL profile for ${editingStudent.fullName}`
                : 'Fill in personal, academic, and address details to save to MySQL'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration form"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Profile Completion
            </span>
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {completion}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>

        <form
          id="student-registration-form"
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 space-y-7 overflow-y-auto px-6 py-5"
        >
          {submitError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {submitError}
            </div>
          )}

          <section className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <User className="h-4 w-4" />
              <span>Personal Information</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="field-fullName"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="field-fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleFieldChange('fullName', e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className={inputClass('fullName')}
                />
                <FieldError message={errors.fullName} />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="field-registrationId"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Student ID / Reg No <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      handleFieldChange(
                        'registrationId',
                        generateNextRegId(existingStudents, totalStudentCount)
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    Auto-fill
                  </button>
                </div>
                <input
                  id="field-registrationId"
                  type="text"
                  value={formData.registrationId}
                  onChange={(e) =>
                    handleFieldChange('registrationId', e.target.value)
                  }
                  placeholder="e.g. EDU-2026-109"
                  className={`${inputClass('registrationId')} font-mono`}
                />
                <FieldError message={errors.registrationId} />
              </div>

              <div>
                <label
                  htmlFor="field-gender"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Gender <span className="text-rose-500">*</span>
                </label>
                <select
                  id="field-gender"
                  value={formData.gender}
                  onChange={(e) => handleFieldChange('gender', e.target.value)}
                  className={inputClass('gender')}
                >
                  <option value="">Select gender</option>
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.gender} />
              </div>

              <div>
                <label
                  htmlFor="field-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  id="field-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="student@edumanage.edu"
                  className={inputClass('email')}
                />
                <FieldError message={errors.email} />
              </div>

              <div>
                <label
                  htmlFor="field-phone"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  id="field-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className={inputClass('phone')}
                />
                <FieldError message={errors.phone} />
              </div>

              <div>
                <label
                  htmlFor="field-dateOfBirth"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Date of Birth <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <input
                  id="field-dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) =>
                    handleFieldChange('dateOfBirth', e.target.value)
                  }
                  className={inputClass('dateOfBirth')}
                />
                <FieldError message={errors.dateOfBirth} />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <BookOpen className="h-4 w-4" />
              <span>Academic Information</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="field-department"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Department <span className="text-rose-500">*</span>
                </label>
                <select
                  id="field-department"
                  value={formData.department}
                  onChange={(e) =>
                    handleFieldChange('department', e.target.value)
                  }
                  className={inputClass('department')}
                >
                  <option value="">Select department</option>
                  {departmentOptions.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.department} />
              </div>

              <div>
                <label
                  htmlFor="field-course"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Course / Degree <span className="text-rose-500">*</span>
                </label>
                <select
                  id="field-course"
                  value={formData.course}
                  onChange={(e) => handleFieldChange('course', e.target.value)}
                  disabled={!formData.department}
                  className={`${inputClass('course')} disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <option value="">
                    {formData.department
                      ? 'Select course / degree'
                      : 'Select department first'}
                  </option>
                  {courseOptions.map((course) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.course} />
              </div>

              <div>
                <label
                  htmlFor="field-academicYear"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Academic Year <span className="text-rose-500">*</span>
                </label>
                <select
                  id="field-academicYear"
                  value={formData.academicYear}
                  onChange={(e) =>
                    handleFieldChange('academicYear', e.target.value)
                  }
                  className={inputClass('academicYear')}
                >
                  <option value="">Select year</option>
                  {academicYearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.academicYear} />
              </div>

              <div>
                <label
                  htmlFor="field-semester"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Semester <span className="text-rose-500">*</span>
                </label>
                <select
                  id="field-semester"
                  value={formData.semester}
                  onChange={(e) => handleFieldChange('semester', e.target.value)}
                  className={inputClass('semester')}
                >
                  <option value="">Select semester</option>
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.semester} />
              </div>

              <div>
                <label
                  htmlFor="field-enrollmentDate"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Enrollment Date <span className="text-rose-500">*</span>
                </label>
                <input
                  id="field-enrollmentDate"
                  type="date"
                  value={formData.enrollmentDate}
                  onChange={(e) =>
                    handleFieldChange('enrollmentDate', e.target.value)
                  }
                  className={inputClass('enrollmentDate')}
                />
                <FieldError message={errors.enrollmentDate} />
              </div>

              <div>
                <label
                  htmlFor="field-status"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Student Status <span className="text-rose-500">*</span>
                </label>
                <select
                  id="field-status"
                  value={formData.status}
                  onChange={(e) => handleFieldChange('status', e.target.value)}
                  className={inputClass('status')}
                >
                  {STUDENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.status} />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <MapPin className="h-4 w-4" />
              <span>Address Details</span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="field-city"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  City
                </label>
                <input
                  id="field-city"
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                  placeholder="e.g. Bengaluru"
                  className={inputClass('city')}
                />
              </div>

              <div>
                <label
                  htmlFor="field-state"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  State / Province
                </label>
                <input
                  id="field-state"
                  type="text"
                  value={formData.state}
                  onChange={(e) => handleFieldChange('state', e.target.value)}
                  placeholder="e.g. Karnataka"
                  className={inputClass('state')}
                />
              </div>

              <div>
                <label
                  htmlFor="field-country"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Country
                </label>
                <input
                  id="field-country"
                  type="text"
                  value={formData.country}
                  onChange={(e) => handleFieldChange('country', e.target.value)}
                  placeholder="e.g. India"
                  className={inputClass('country')}
                />
              </div>
            </div>
          </section>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="student-registration-form"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 transition-all cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Register Student'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
