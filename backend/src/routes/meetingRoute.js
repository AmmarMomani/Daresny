const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/meetingController');

router.use(authenticate, authorize('student', 'teacher'));

router.post('/trackUserJoining', c.trackUserJoining);
router.post('/trackUserLeaving', c.trackUserLeaving);

module.exports = router;
