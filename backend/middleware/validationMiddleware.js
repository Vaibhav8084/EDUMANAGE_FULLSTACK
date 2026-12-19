const { body, param, query, validationResult } = require('express-validator');
const { SORT_KEYS, UPDATABLE_FIELDS } = require('../models/studentModel');

const ALLOWED_STATUSES = ['Active', 'Inactive', 'Graduated'];

/**
 * Format express-validator errors into a consistent JSON response.
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: errors.array({ onlyFirstError: true }).map((err) => ({
      field: err.path,
      message: err.msg,
    })),
  });
}

/**
 * Ensure PUT request bodies contain at least one valid updatable field.
 */
function requireAtLeastOneUpdatableField(req, res, next) {
  const bodyKeys = req.body && typeof req.body === 'object' ? Object.keys(req.body) : [];
  const hasValidField = bodyKeys.some((key) => UPDATABLE_FIELDS.includes(key));

  if (!hasValidField) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: [
        {
          field: 'body',
          message: `At least one updatable field is required (${UPDATABLE_FIELDS.join(', ')})`,
        },
      ],
    });
  }

  return next();
}

function normalizeEmptyToNull(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
}

/**
 * Build shared field validation rules for single-student create/update or bulk items.
 * @param {boolean} isUpdate
 * @param {string} prefix
 */
function buildStudentBodyRules(isUpdate, prefix = '') {
  const field = (name) => body(prefix ? `${prefix}.${name}` : name);
  const requiredOrOptional = (chain, fieldLabel) =>
    isUpdate
      ? chain.optional()
      : chain.notEmpty().withMessage(`${fieldLabel} is required`);

  return [
    requiredOrOptional(field('student_id').trim(), 'Student ID')
      .isLength({ min: 2, max: 20 })
      .withMessage('Student ID must be between 2 and 20 characters')
      .matches(/^[A-Za-z0-9_-]+$/)
      .withMessage('Student ID may only contain letters, numbers, hyphens, and underscores'),

    requiredOrOptional(field('full_name').trim(), 'Full name')
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters'),

    requiredOrOptional(field('email').trim(), 'Email')
      .isLength({ max: 100 })
      .withMessage('Email must not exceed 100 characters')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),

    field('phone')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ min: 7, max: 20 })
      .withMessage('Phone number must be between 7 and 20 characters')
      .matches(/^[+]?[0-9\s().-]+$/)
      .withMessage('Phone number format is invalid')
      .custom((value) => {
        const digits = String(value).replace(/\D/g, '');
        if (digits.length < 7 || digits.length > 15) {
          throw new Error('Phone number must contain between 7 and 15 digits');
        }
        return true;
      }),

    field('date_of_birth')
      .optional({ values: 'falsy' })
      .isISO8601({ strict: true, strictSeparator: true })
      .withMessage('Date of birth must be a valid date in YYYY-MM-DD format')
      .custom((value) => {
        const dob = new Date(value);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (dob > today) {
          throw new Error('Date of birth cannot be in the future');
        }
        if (dob.getUTCFullYear() < 1940) {
          throw new Error('Date of birth must be after 1940');
        }
        return true;
      }),

    field('gender')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ min: 1, max: 30 })
      .withMessage('Gender must be between 1 and 30 characters'),

    requiredOrOptional(field('department').trim(), 'Department')
      .isLength({ min: 2, max: 100 })
      .withMessage('Department must be between 2 and 100 characters'),

    requiredOrOptional(field('course').trim(), 'Course')
      .isLength({ min: 2, max: 100 })
      .withMessage('Course must be between 2 and 100 characters'),

    field('semester')
      .optional({ values: 'falsy' })
      .isInt({ min: 1, max: 12 })
      .withMessage('Semester must be an integer between 1 and 12')
      .toInt(),

    field('academic_year')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('Academic year must be between 3 and 30 characters'),

    field('enrollment_date')
      .optional({ values: 'falsy' })
      .isISO8601({ strict: true, strictSeparator: true })
      .withMessage('Enrollment date must be a valid date in YYYY-MM-DD format'),

    field('status')
      .optional({ values: 'falsy' })
      .trim()
      .isIn(ALLOWED_STATUSES)
      .withMessage(`Status must be one of: ${ALLOWED_STATUSES.join(', ')}`),

    field('city')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 80 })
      .withMessage('City must not exceed 80 characters'),

    field('state')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 80 })
      .withMessage('State must not exceed 80 characters'),

    field('country')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 80 })
      .withMessage('Country must not exceed 80 characters'),

    field('is_sample')
      .optional()
      .isBoolean()
      .withMessage('is_sample must be a boolean')
      .toBoolean(),

    // Normalize empty strings on nullable fields to null after validation
    ...['phone', 'date_of_birth', 'gender', 'semester', 'academic_year', 'enrollment_date', 'city', 'state', 'country'].map(
      (optionalField) => field(optionalField).customSanitizer(normalizeEmptyToNull)
    ),
  ];
}

const validateStudentIdParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Student ID parameter must be a positive integer')
    .toInt(),
  handleValidationErrors,
];

const createStudentValidation = [
  ...buildStudentBodyRules(false),
  handleValidationErrors,
];

const updateStudentValidation = [
  requireAtLeastOneUpdatableField,
  ...buildStudentBodyRules(true),
  handleValidationErrors,
];

const bulkCreateValidation = [
  body('students')
    .isArray({ min: 1, max: 200 })
    .withMessage('students must be a non-empty array with at most 200 records'),
  ...buildStudentBodyRules(false, 'students.*'),
  handleValidationErrors,
];

const listStudentsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100')
    .toInt(),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must not exceed 100 characters'),
  query('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department filter must not exceed 100 characters'),
  query('status')
    .optional()
    .trim()
    .isIn(ALLOWED_STATUSES)
    .withMessage(`Status filter must be one of: ${ALLOWED_STATUSES.join(', ')}`),
  query('semester')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Semester filter must be an integer between 1 and 12')
    .toInt(),
  query('sortBy')
    .optional()
    .trim()
    .isIn(SORT_KEYS)
    .withMessage(`sortBy must be one of: ${SORT_KEYS.join(', ')}`),
  handleValidationErrors,
];

module.exports = {
  validateStudentIdParam,
  createStudentValidation,
  updateStudentValidation,
  bulkCreateValidation,
  listStudentsValidation,
};
