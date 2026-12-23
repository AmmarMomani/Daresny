const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/userAsStudentController');

// Public: browsing does not need an account.
router.get('/getTeachers', c.getAllTeachersWithAvailableLectures);
router.get('/getTeacherLectures/:teacherId', c.getTeacherLectures);

router.use(authenticate, authorize('student'));
router.get('/getTeacherData/:teacherId', c.getTeacherDataForStudent);
router.get('/profileData', c.profileData);
router.post('/addBalance', c.addBalance);

module.exports = router;
