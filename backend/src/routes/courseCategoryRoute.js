const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const c = require('../controllers/courseCategoryController');

router.post('/createCourseCategory', authenticate, authorize('admin'), c.createCourseCategory);
router.get('/getAllCourseCategories', c.getAllCourseCategories);

module.exports = router;
