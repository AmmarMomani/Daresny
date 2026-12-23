const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { authenticate } = require('../middlewares/auth');
const c = require('../controllers/userController');

const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many attempts. Try again in 15 minutes.' },
});

router.post('/register', loginLimit, c.registerUser);
router.post('/login', loginLimit, c.loginUser);
router.put('/editAccountInfo', authenticate, c.editAccountInfo);
router.get('/userBalance', authenticate, c.getUserBalance);

module.exports = router;
