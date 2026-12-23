const mongoose = require('mongoose');

/**
 * the reservarion id the same with room id in the ZeGoCloud SDK
 */
const reservationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
  status: { 
      type: String, 
      enum: ['pending', 'confirmed', 'rejected', 'canceled', 'completed', 'not given', 'in-progress'], 
      default: 'pending'
  },
  studentJoinTime: { type: Date, required: false, default: null }, // Time when the student joins the meeting
  teacherJoinTime: { type: Date, required: false, default: null }, // Time when the teacher joins the meeting

  studentLeaveTime: { type: Date, required: false, default: null }, // Time when the student leaves the meeting
  teacherLeaveTime: { type: Date, required: false, default: null }, // Time when the teacher leaves the meeting

  completedTime: { type: Date, required: false, default: null }, // Time when the meeting is completed

  cancelledBy: { 
      type: String, 
      enum: ['student', 'teacher', 'system'], 
      default: null 
  }, // Who cancelled the reservation

}, { timestamps: true });


const Reservation = mongoose.model('Reservation', reservationSchema);
module.exports = Reservation;