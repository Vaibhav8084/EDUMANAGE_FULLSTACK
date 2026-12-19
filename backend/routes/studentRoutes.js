const express = require('express');
const {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getStudentStats,
  bulkCreateStudents,
  seedSampleStudents,
  clearAllStudents,
} = require('../controllers/studentController');
const {
  validateStudentIdParam,
  createStudentValidation,
  updateStudentValidation,
  bulkCreateValidation,
  listStudentsValidation,
} = require('../middleware/validationMiddleware');

const router = express.Router();

// Collection & utility routes must come before /:id
router.get('/stats', getStudentStats);
router.post('/seed', seedSampleStudents);
router.post('/bulk', bulkCreateValidation, bulkCreateStudents);
router.delete('/clear', clearAllStudents);

router.post('/', createStudentValidation, createStudent);
router.get('/', listStudentsValidation, getAllStudents);
router.get('/:id', validateStudentIdParam, getStudentById);
router.put('/:id', validateStudentIdParam, updateStudentValidation, updateStudent);
router.delete('/:id', validateStudentIdParam, deleteStudent);

module.exports = router;
