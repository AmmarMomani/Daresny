const asyncHandler = require('express-async-handler');
const Lecture = require('../models/lectureModel');
const CourseCategory = require('../models/courseCategoryModel');
const { availableLecturesPipeline, paginate } = require('../services/lectureSearch');
const { HttpError, pagination, queryString } = require('../utils/http');

/** POST /api/lecture/createLecture */
exports.createLecture = asyncHandler(async (req, res) => {
  const { maxStudents, price, appointment, period, course, category, title, courseType, description } = req.body;

  if (!(new Date(appointment) > new Date())) throw new HttpError(400, 'Choose a time in the future.');
  const categoryId = category?._id || category;
  if (typeof categoryId !== 'string' || !(await CourseCategory.exists({ _id: categoryId }))) {
    throw new HttpError(400, 'Choose a subject from the list.');
  }

  const lecture = await Lecture.create({
    teacher: req.user.id,
    maxStudents, price, appointment, period, course, title, courseType, description,
    category: categoryId,
  });
  res.status(201).json({ success: true, data: lecture });
});

/** GET /api/lecture/getAllLecturesWithFilter?page&limit&category&search&courseType&rating */
exports.getAllLectures = asyncHandler(async (req, res) => {
  const { limit, skip } = pagination(req.query);
  const pipeline = [
    ...availableLecturesPipeline(req.query),
    { $sort: { appointment: 1, _id: 1 } },
    {
      $project: {
        title: 1, course: 1, price: 1, description: 1, appointment: 1, period: 1, courseType: 1, maxStudents: 1, status: 1,
        teacher: { _id: 1, userName: 1, avarigeRatingIfTeacher: 1 },
        category: { _id: 1, name: 1, description: 1 },
      },
    },
  ];
  const { data, total } = await paginate(Lecture, pipeline, { skip, limit });
  res.json({ success: true, length: data.length, totalPages: Math.ceil(total / limit), data });
});

/** GET /api/lecture/searchLectures?search= (suggestions for the search box) */
exports.searchLectures = asyncHandler(async (req, res) => {
  const search = queryString(req.query.search);
  if (!search) return res.json({ success: true, length: 0, data: [] });

  const lectures = await Lecture.aggregate([...availableLecturesPipeline({ search }), { $limit: 20 }]);
  const term = search.toLowerCase();
  const suggestions = lectures
    .flatMap((l) => [l.teacher.userName, l.title, l.course, l.category.name])
    .filter((text) => text.toLowerCase().includes(term));
  const data = [...new Set(suggestions)].slice(0, 8);
  res.json({ success: true, length: data.length, data });
});

/** GET /api/lecture/getLectureById/:id */
exports.getLectureById = asyncHandler(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id)
    .select('-comments -student -reservationId')
    .populate('teacher', 'userName lecturesGiven ratingTimesIfTeacher avarigeRatingIfTeacher')
    .populate('category', 'name description');
  if (!lecture) throw new HttpError(404, 'Lesson not found.');
  res.json({ success: true, data: lecture });
});
