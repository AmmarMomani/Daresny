const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/lectureController');

router.post('/createLecture', authenticate, authorize('teacher'), c.createLecture);
router.get('/getAllLecturesWithFilter', c.getAllLectures);
router.get('/searchLectures', c.searchLectures);
router.get('/getLectureById/:id', c.getLectureById);

module.exports = router;
