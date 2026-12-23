const { queryString, escapeRegex } = require('../utils/http');

const join = (from, localField) => [
  { $lookup: { from, localField, foreignField: '_id', as: localField } },
  { $unwind: `$${localField}` },
];

const matchText = (search) => {
  const pattern = { $regex: escapeRegex(search), $options: 'i' };
  return {
    $match: {
      $or: [{ title: pattern }, { course: pattern }, { 'teacher.userName': pattern }, { 'category.name': pattern }],
    },
  };
};

/** Stages that select bookable lectures, joined with teacher and category. */
exports.availableLecturesPipeline = (query) => {
  const category = queryString(query.category);
  const courseType = queryString(query.courseType);
  const search = queryString(query.search);
  const rating = parseFloat(query.rating);

  return [
    { $match: { status: 'available', appointment: { $gt: new Date() }, ...(courseType && { courseType }) } },
    ...join('users', 'teacher'),
    { $match: { 'teacher.isBlocked': { $ne: true } } },
    ...join('coursecategories', 'category'),
    ...(category ? [{ $match: { 'category.name': category } }] : []),
    ...(search ? [matchText(search)] : []),
    ...(Number.isFinite(rating) ? [{ $match: { 'teacher.avarigeRatingIfTeacher': { $gte: rating } } }] : []),
  ];
};

exports.paginate = async (Model, pipeline, { skip, limit }) => {
  const [result] = await Model.aggregate([
    ...pipeline,
    { $facet: { data: [{ $skip: skip }, { $limit: limit }], count: [{ $count: 'total' }] } },
  ]);
  return { data: result.data, total: result.count[0]?.total || 0 };
};
