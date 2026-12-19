const StudentModel = require('../models/studentModel');
const { SAMPLE_STUDENTS } = require('../config/seedData');
const { AppError } = require('../middleware/errorMiddleware');

/**
 * Extract only allowed student fields from req.body.
 * @param {object} body
 * @returns {object}
 */
function pickStudentFields(body) {
  const payload = {};
  for (const field of StudentModel.UPDATABLE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  return payload;
}

/**
 * Throw a 409 Conflict error if student_id or email collides with an existing record.
 */
async function ensureUniqueStudent({ student_id, email, excludeId }) {
  const duplicate = await StudentModel.findDuplicate({
    student_id,
    email,
    excludeId,
  });

  if (duplicate) {
    const label = duplicate.field === 'student_id' ? 'Student ID' : 'Email address';
    throw new AppError(`${label} already exists`, 409);
  }
}

/**
 * POST /api/students
 * Register a new student in MySQL.
 */
async function createStudent(req, res, next) {
  try {
    const studentData = pickStudentFields(req.body);

    await ensureUniqueStudent({
      student_id: studentData.student_id,
      email: studentData.email,
    });

    const createdStudent = await StudentModel.create(studentData);

    return res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: createdStudent,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/students
 * Retrieve students with server-side pagination, search, filtering, and sorting.
 */
async function getAllStudents(req, res, next) {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = req.query.search || undefined;
    const department = req.query.department || undefined;
    const status = req.query.status || undefined;
    const semester = req.query.semester !== undefined ? Number(req.query.semester) : undefined;
    const sortBy = req.query.sortBy || 'date-desc';

    const result = await StudentModel.findAll({
      page,
      limit,
      search,
      department,
      status,
      semester,
      sortBy,
    });

    return res.status(200).json({
      success: true,
      message: 'Students retrieved successfully',
      data: result.students,
      pagination: result.pagination,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/students/:id
 * Retrieve a single student by database ID.
 */
async function getStudentById(req, res, next) {
  try {
    const student = await StudentModel.findById(req.params.id);
    if (!student) {
      throw new AppError('Student not found', 404);
    }

    return res.status(200).json({
      success: true,
      message: 'Student retrieved successfully',
      data: student,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/students/:id
 * Update an existing student record.
 */
async function updateStudent(req, res, next) {
  try {
    const id = req.params.id;
    const existingStudent = await StudentModel.findById(id);

    if (!existingStudent) {
      throw new AppError('Student not found', 404);
    }

    const updateData = pickStudentFields(req.body);

    await ensureUniqueStudent({
      student_id: updateData.student_id,
      email: updateData.email,
      excludeId: id,
    });

    const updatedStudent = await StudentModel.updateById(id, updateData);

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      data: updatedStudent,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/students/:id
 * Delete a student record by database ID.
 */
async function deleteStudent(req, res, next) {
  try {
    const deleted = await StudentModel.deleteById(req.params.id);
    if (!deleted) {
      throw new AppError('Student not found', 404);
    }

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/students/stats
 * Return aggregate counts, department distribution, and recent students.
 */
async function getStudentStats(req, res, next) {
  try {
    const stats = await StudentModel.getStats();

    return res.status(200).json({
      success: true,
      message: 'Student statistics retrieved successfully',
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/students/bulk
 * Bulk import students while automatically skipping duplicate IDs or emails.
 */
async function bulkCreateStudents(req, res, next) {
  try {
    const normalized = req.body.students.map((item) => pickStudentFields(item));
    const result = await StudentModel.bulkCreate(normalized);

    return res.status(201).json({
      success: true,
      message: `Imported ${result.insertedCount} student(s)`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/students/seed
 * Idempotently restore the sample dataset into MySQL.
 */
async function seedSampleStudents(req, res, next) {
  try {
    const result = await StudentModel.bulkCreate(SAMPLE_STUDENTS);
    const stats = await StudentModel.getStats();

    return res.status(200).json({
      success: true,
      message:
        result.insertedCount > 0
          ? `Inserted ${result.insertedCount} sample student(s) into MySQL`
          : 'Sample student dataset is already present in MySQL',
      data: {
        insertedCount: result.insertedCount,
        skippedCount: result.skippedCount,
        totalStudents: stats.totalStudents,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/students/clear?confirm=true
 * Remove all student records from MySQL.
 */
async function clearAllStudents(req, res, next) {
  try {
    if (String(req.query.confirm).toLowerCase() !== 'true') {
      throw new AppError('Confirmation query parameter (?confirm=true) is required', 400);
    }

    const deletedCount = await StudentModel.deleteAll();

    return res.status(200).json({
      success: true,
      message: `Removed ${deletedCount} student record(s) from MySQL`,
      data: { deletedCount },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getStudentStats,
  bulkCreateStudents,
  seedSampleStudents,
  clearAllStudents,
};
