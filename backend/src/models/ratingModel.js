const mongoose = require('mongoose');

// the student rate the teacher only and after the lecture is completed
const ratingSchema = new mongoose.Schema({
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // the rating was after this lecture 
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true, unique: true },
    
    rating: { type: Number, required: true, min: 1, max: 5 },
    review: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

const Rating = mongoose.model('Rating', ratingSchema);
module.exports = Rating;
