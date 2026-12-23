const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userName: {type: String,required: true,trim: true},
    email: {type: String,required: true,unique: true,trim: true},
    password: {type: String,required: true},
    role: {type: String, required: true, enum: ['student', 'teacher', 'admin']}, // if student or teacher or admin (just one account for admin)
    balance: {type: Number, default: 0},
    lecturesGiven: {type: Number, default: 0}, // Number of Lectures Given if teacher 
    lecturesTaken: {type: Number, default: 0}, // Number of Lectures Taken if student

    // this will fill and add when the teacher is rated by student
    // the reating in separate model (Schema) called Rating
    ratingTimesIfTeacher: {type: Number, default: 0}, // Number of times the teacher has been rated
    avarigeRatingIfTeacher: {type: Number, default: 0}, // Average rating of the teacher

    lastThreeLecturesForStudent: [{
        lectureId: {type: mongoose.Schema.Types.ObjectId, ref: 'Lecture'},
        date: {type: Date, default: Date.now}
    }],

    lastThreeLecturesForTeacher: [{
        lectureId: {type: mongoose.Schema.Types.ObjectId, ref: 'Lecture'},
        date: {type: Date, default: Date.now}
    }],
    
    isBlocked: {type: Boolean, default: false}, // if user is blocked by admin
    isVerified: {type: Boolean, default: true}, // if user is verified by admin
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;