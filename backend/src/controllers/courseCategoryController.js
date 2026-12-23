const asyncHandler = require('express-async-handler');
const CourseCategory = require('../models/courseCategoryModel');

/** POST /api/category/createCourseCategory */
exports.createCourseCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const category = await CourseCategory.create({ name, description });
  res.status(201).json({ success: true, data: category });
});

/** GET /api/category/getAllCourseCategories */
exports.getAllCourseCategories = asyncHandler(async (req, res) => {
  const categories = await CourseCategory.find({}, 'name description').sort({ name: 1 });
  res.json({ success: true, data: categories });
});
