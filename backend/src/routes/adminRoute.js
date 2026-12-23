const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/adminController');

router.use(authenticate, authorize('admin'));

router.get('/all-users', c.getAllUsers);
router.get('/users-stats', c.getUsersStats);
router.post('/block-user', c.blockUser);
router.post('/unblock-user', c.unblockUser);
router.get('/user-lectures-history/:userId', c.getUserLecturesHistory);

module.exports = router;
