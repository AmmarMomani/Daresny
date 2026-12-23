const mongoose = require('mongoose');

const lectureSchema = new mongoose.Schema({
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false }, 
    maxStudents: { type: Number, required: false, default: 1 },
    price: { type: Number, required: true, min: [0, 'Price cannot be negative.'] },
    appointment: { type: Date, required: true },
    period: { type: Number, required: true, min: [15, 'A lesson must be at least 15 minutes.'], max: [480, 'A lesson cannot be longer than 8 hours.'] },  // in minutes
    course: { type: String, required: true },   // the name of course 
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'CourseCategory', required: true },
    courseType: { type: String, required: true, enum: ['university', 'school'] },
    title: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, required: false, default: 'available', enum: ['available', 'completed', 'reserved', 'not-reserved', 'not given'] },
    reservationId: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: false }],


    comments: [{ type: String, required: false }], // Changed to array of strings
    rate: { type: Number, required: false },
}, { timestamps: true });

const Lecture = mongoose.model('Lecture', lectureSchema);
module.exports = Lecture;