import { AVATAR_GRADIENTS } from '../data/constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[0-9\s().-]{7,20}$/;
const REG_ID_REGEX = /^[A-Za-z0-9_-]{2,20}$/;

export function getAvatarGradient(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[index];
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Calculates profile completion percentage across all 15 student attributes.
 */
export function calculateProfileCompletion(student) {
  const fields = [
    'fullName',
    'registrationId',
    'email',
    'phone',
    'dateOfBirth',
    'gender',
    'department',
    'course',
    'academicYear',
    'semester',
    'enrollmentDate',
    'status',
    'city',
    'state',
    'country',
  ];
  const filled = fields.filter((key) => {
    const val = student?.[key];
    return typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
  }).length;
  return Math.round((filled / fields.length) * 100);
}

/**
 * Validates student registration/edit form fields before API submission.
 * Uniqueness against the full database is also enforced by the MySQL API.
 */
export function validateStudentForm(formData, existingStudents = [], editingStudentId = null) {
  const errors = {};
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  if (!formData.fullName?.trim()) {
    errors.fullName = 'Full name is required.';
  } else if (formData.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }

  const trimmedRegId = formData.registrationId?.trim() || '';
  if (!trimmedRegId) {
    errors.registrationId = 'Registration ID is required.';
  } else if (!REG_ID_REGEX.test(trimmedRegId)) {
    errors.registrationId =
      'Registration ID must be 2–20 characters (letters, numbers, hyphens, underscores).';
  } else {
    const duplicate = existingStudents.find(
      (s) =>
        s.id !== editingStudentId &&
        s.registrationId.trim().toLowerCase() === trimmedRegId.toLowerCase()
    );
    if (duplicate) {
      errors.registrationId = `Registration ID "${trimmedRegId}" is already assigned to ${duplicate.fullName}.`;
    }
  }

  const trimmedEmail = formData.email?.trim() || '';
  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address (e.g. name@domain.com).';
  } else {
    const duplicateEmail = existingStudents.find(
      (s) =>
        s.id !== editingStudentId &&
        s.email.trim().toLowerCase() === trimmedEmail.toLowerCase()
    );
    if (duplicateEmail) {
      errors.email = `Email "${trimmedEmail}" is already registered to ${duplicateEmail.fullName}.`;
    }
  }

  const trimmedPhone = formData.phone?.trim() || '';
  const digitCount = trimmedPhone.replace(/\D/g, '').length;
  if (!trimmedPhone) {
    errors.phone = 'Phone number is required.';
  } else if (
    trimmedPhone.length > 20 ||
    !PHONE_REGEX.test(trimmedPhone) ||
    digitCount < 7 ||
    digitCount > 15
  ) {
    errors.phone = 'Enter a valid phone number (7–15 digits).';
  }

  if (formData.dateOfBirth) {
    const dob = new Date(formData.dateOfBirth);
    if (Number.isNaN(dob.getTime())) {
      errors.dateOfBirth = 'Enter a valid date of birth.';
    } else if (dob > today) {
      errors.dateOfBirth = 'Date of birth cannot be in the future.';
    } else if (dob.getFullYear() < 1940) {
      errors.dateOfBirth = 'Enter a valid birth year after 1940.';
    }
  }

  if (!formData.gender) {
    errors.gender = 'Please select a gender.';
  }

  if (!formData.department) {
    errors.department = 'Please select a department.';
  }

  if (!formData.course) {
    errors.course = 'Please select a course or degree.';
  }

  if (!formData.academicYear) {
    errors.academicYear = 'Please select an academic year.';
  }

  if (!formData.semester) {
    errors.semester = 'Please select a semester.';
  }

  if (!formData.enrollmentDate) {
    errors.enrollmentDate = 'Enrollment date is required.';
  } else {
    const enroll = new Date(formData.enrollmentDate);
    if (Number.isNaN(enroll.getTime())) {
      errors.enrollmentDate = 'Enter a valid enrollment date.';
    }
  }

  if (!formData.status) {
    errors.status = 'Please select a student status.';
  }

  return errors;
}
