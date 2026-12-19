import {
  ACADEMIC_YEARS,
  DEPARTMENTS,
  GENDERS,
  SEMESTERS,
  STUDENT_STATUSES,
} from '../data/constants';

const CSV_HEADERS = [
  'registrationId',
  'fullName',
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

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportStudentsToCsv(students) {
  const headerLine = CSV_HEADERS.join(',');
  const rows = students.map((student) =>
    CSV_HEADERS.map((key) => escapeCsvCell(student[key])).join(',')
  );
  const csvContent = [headerLine, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `edumanage-students-${dateTag}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parses CSV text into student payloads ready for MySQL bulk import.
 */
export function parseStudentsFromCsv(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      imported: [],
      skipped: 0,
      error: 'CSV file must include a header row and at least one student row.',
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const seenIds = new Set();
  const seenEmails = new Set();

  const imported = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]);
    const record = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? '';
    });

    const regId = (record.registrationId || record.student_id || '').trim();
    const fullName = (record.fullName || record.full_name || '').trim();
    const email = (record.email || '').trim().toLowerCase();

    if (
      !regId ||
      !fullName ||
      !email ||
      seenIds.has(regId.toLowerCase()) ||
      seenEmails.has(email)
    ) {
      skipped += 1;
      continue;
    }

    seenIds.add(regId.toLowerCase());
    seenEmails.add(email);

    imported.push({
      registrationId: regId,
      fullName,
      email,
      phone: record.phone?.trim() || '',
      dateOfBirth: record.dateOfBirth?.trim() || '',
      gender: GENDERS.includes(record.gender) ? record.gender : 'Prefer not to say',
      department: record.department?.trim() || DEPARTMENTS[0],
      course: record.course?.trim() || 'B.Tech Computer Science',
      academicYear: ACADEMIC_YEARS.includes(record.academicYear)
        ? record.academicYear
        : '1st Year',
      semester: SEMESTERS.includes(record.semester) ? record.semester : 'Semester 1',
      enrollmentDate: record.enrollmentDate?.trim() || new Date().toISOString().slice(0, 10),
      status: STUDENT_STATUSES.includes(record.status) ? record.status : 'Active',
      city: record.city?.trim() || '',
      state: record.state?.trim() || '',
      country: record.country?.trim() || '',
    });
  }

  return { imported, skipped, error: null };
}
