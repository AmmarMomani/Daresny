const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/userAsTeacherController');

router.use(authenticate, authorize('teacher'));

router.get('/totalRevenuesLastMonth', c.getTotalRevenueLastMonth);
router.get('/totalRevenues', c.getTotalRevenue);
router.get('/totalDoneLectures', c.getTotalDoneLectures);
router.post('/withdrawBalance', c.withdrawBalance);
router.get('/profileData', c.profileData);

module.exports = router;
