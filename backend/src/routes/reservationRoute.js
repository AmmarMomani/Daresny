const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/reservationController');

const student = authorize('student');
const teacher = authorize('teacher');

router.use(authenticate);

router.post('/addNewReservation', student, c.addReservation);
router.get('/getConfirmedReservationsForStudent', student, c.getReservationsForStudent);

router.get('/getPendingReservationsForTeacher', teacher, c.getPendingReservationsForTeacher);
router.get('/getSpecificReservation/:id', teacher, c.getSpecificReservation);
router.post('/confirmationReservation', teacher, c.confirmOrRejectReservation);
router.get('/getConfirmedReservationsForTeacher', teacher, c.getReservationsForTeacher);

router.post('/cancelReservation', authorize('student', 'teacher'), c.cancelReservation);

module.exports = router;
