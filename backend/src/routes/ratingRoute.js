const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/ratingController');

router.post('/addRating', authenticate, authorize('student'), c.addRating);
router.get('/getRating/:teacherId', c.getRating);

module.exports = router;
