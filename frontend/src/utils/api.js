const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

const BACKEND_TO_FRONTEND_FIELD = {
  student_id: 'registrationId',
  full_name: 'fullName',
  email: 'email',
  phone: 'phone',
  date_of_birth: 'dateOfBirth',
  gender: 'gender',
  department: 'department',
  course: 'course',
  semester: 'semester',
  academic_year: 'academicYear',
  enrollment_date: 'enrollmentDate',
  status: 'status',
  city: 'city',
  state: 'state',
  country: 'country',
};

export function parseSemesterNumber(semesterValue) {
  if (typeof semesterValue === 'number' && Number.isInteger(semesterValue)) {
    return semesterValue;
  }
  if (typeof semesterValue === 'string') {
    const match = semesterValue.match(/\d+/);
    if (match) return Number(match[0]);
  }
  return null;
}

export function mapApiToFrontend(row) {
  return {
    id: row.id,
    registrationId: row.student_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    dateOfBirth: row.date_of_birth || '',
    gender: row.gender || '',
    department: row.department,
    course: row.course,
    semester: row.semester ? `Semester ${row.semester}` : '',
    academicYear: row.academic_year || '',
    enrollmentDate: row.enrollment_date || '',
    status: row.status || 'Active',
    city: row.city || '',
    state: row.state || '',
    country: row.country || '',
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapFrontendToApi(data) {
  return {
    student_id: data.registrationId?.trim(),
    full_name: data.fullName?.trim(),
    email: data.email?.trim(),
    phone: data.phone?.trim() || null,
    date_of_birth: data.dateOfBirth || null,
    gender: data.gender || null,
    department: data.department?.trim(),
    course: data.course?.trim(),
    semester: parseSemesterNumber(data.semester),
    academic_year: data.academicYear?.trim() || null,
    enrollment_date: data.enrollmentDate || null,
    status: data.status || 'Active',
    city: data.city?.trim() || null,
    state: data.state?.trim() || null,
    country: data.country?.trim() || null,
    ...(typeof data.isSample === 'boolean' ? { is_sample: data.isSample } : {}),
  };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error(
      payload?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;

    if (Array.isArray(payload?.errors)) {
      const fieldErrors = {};
      for (const item of payload.errors) {
        const mappedKey = BACKEND_TO_FRONTEND_FIELD[item.field] || item.field;
        if (mappedKey && !fieldErrors[mappedKey]) {
          fieldErrors[mappedKey] = item.message;
        }
      }
      error.fieldErrors = fieldErrors;
    } else if (response.status === 409 && payload?.message) {
      if (payload.message.toLowerCase().includes('student id')) {
        error.fieldErrors = { registrationId: payload.message };
      } else if (payload.message.toLowerCase().includes('email')) {
        error.fieldErrors = { email: payload.message };
      }
    }

    throw error;
  }

  return payload;
}

export async function checkApiHealth() {
  return request('/health');
}

export async function fetchStudentStats() {
  const res = await request('/students/stats');
  const stats = res.data || {};
  return {
    ...stats,
    recentStudents: Array.isArray(stats.recentStudents)
      ? stats.recentStudents.map(mapApiToFrontend)
      : [],
  };
}

export async function fetchStudents({
  page = 1,
  limit = 10,
  search = '',
  department = 'all',
  status = 'all',
  semester = 'all',
  sortBy = 'date-desc',
  signal,
} = {}) {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));

  if (search && search.trim()) {
    params.set('search', search.trim());
  }
  if (department && department !== 'all') {
    params.set('department', department);
  }
  if (status && status !== 'all') {
    params.set('status', status);
  }
  if (semester && semester !== 'all') {
    const semNum = parseSemesterNumber(semester);
    if (semNum) params.set('semester', String(semNum));
  }
  if (sortBy) {
    params.set('sortBy', sortBy);
  }

  const res = await request(`/students?${params.toString()}`, { signal });
  return {
    students: Array.isArray(res.data) ? res.data.map(mapApiToFrontend) : [],
    pagination: res.pagination || {
      total: 0,
      page: 1,
      limit,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
}

export async function fetchAllMatchingStudents(filters = {}) {
  const firstPage = await fetchStudents({ ...filters, page: 1, limit: 100 });
  const rows = [...firstPage.students];
  const totalPages = firstPage.pagination?.totalPages || 0;

  for (let page = 2; page <= totalPages; page += 1) {
    const next = await fetchStudents({ ...filters, page, limit: 100 });
    rows.push(...next.students);
  }

  return rows;
}

export async function createStudentApi(formData) {
  const payload = mapFrontendToApi({ ...formData, isSample: false });
  const res = await request('/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapApiToFrontend(res.data);
}

export async function updateStudentApi(id, formData) {
  const payload = mapFrontendToApi(formData);
  const res = await request(`/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapApiToFrontend(res.data);
}

export async function deleteStudentApi(id) {
  return request(`/students/${id}`, {
    method: 'DELETE',
  });
}

export async function bulkImportStudentsApi(students) {
  const payload = {
    students: students.map((item) => mapFrontendToApi({ ...item, isSample: false })),
  };
  const res = await request('/students/bulk', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function seedSampleStudentsApi() {
  return request('/students/seed', {
    method: 'POST',
  });
}

export async function clearAllStudentsApi() {
  return request('/students/clear?confirm=true', {
    method: 'DELETE',
  });
}
