const mongoose = require('mongoose');

const CourseCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    unique: true,
    trim: true,
    maxlength: [50, 'Name can not be more than 50 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a description'],
    maxlength: [500, 'Description can not be more than 500 characters']
  },
  countOfCourses: {
    type: Number,
    default: 0
  },
  countOfLectures: {
    type: Number,
    default: 0
  },
  countOfTeachers: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('CourseCategory', CourseCategorySchema);