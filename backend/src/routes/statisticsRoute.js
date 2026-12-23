const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/statisticsController');

router.use(authenticate, authorize('admin'));

router.get('/totalUsersCount', c.getUsersCount);
router.get('/availableLecturesCount', c.getAvailableLecturesCount);
router.get('/inProgressReservationsCount', c.getInProgressReservationsCount);
router.get('/availableLectureCountsByDate', c.getAvailableLectureCountsByDate);
router.get('/completedReservationsByDate', c.getCompletedReservationsByDate);

module.exports = router;
