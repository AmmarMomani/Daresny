const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const { getMeetingToken } = require('../controllers/meetingController');

router.post('/getToken', authenticate, authorize('student', 'teacher'), getMeetingToken);

module.exports = router;
