const Reservation = require('../models/reservationModel');
const Lecture = require('../models/lectureModel');
const User = require('../models/userModel');
const { sendInvoice, inBackground } = require('./notificationService');

const ACTIVE = ['pending', 'confirmed', 'in-progress'];
const GRACE_MINUTES = 60;

const lectureEnd = (lecture) => new Date(lecture.appointment.getTime() + lecture.period * 60000);

/** Total price of the lessons a student has booked but not paid for yet. */
async function committedAmount(studentId) {
  const reservations = await Reservation.find({ studentId, status: { $in: ACTIVE } }).populate('lectureId', 'price');
  return reservations.reduce((sum, r) => sum + (r.lectureId?.price || 0), 0);
}

/** Puts a lecture back on the timetable, or retires it if its time has passed. */
async function releaseLecture(reservation) {
  const lecture = await Lecture.findById(reservation.lectureId);
  if (!lecture || lecture.status !== 'reserved') return;
  lecture.status = lecture.appointment > new Date() ? 'available' : 'not-reserved';
  lecture.reservationId.pull(reservation._id);
  await lecture.save();
}

/**
 * Completes a lesson and moves the money. The status change is atomic, so the
 * payment happens once even if both people leave at the same moment.
 * Returns the completed reservation, or null if it was already settled.
 */
async function settleReservation(reservationId) {
  const now = new Date();
  const reservation = await Reservation.findOneAndUpdate(
    { _id: reservationId, status: 'in-progress' },
    { $set: { status: 'completed', completedTime: now } },
    { returnDocument: 'after' }
  );
  if (!reservation) return null;

  const lecture = await Lecture.findByIdAndUpdate(
    reservation.lectureId,
    { $set: { status: 'completed', student: reservation.studentId } },
    { returnDocument: 'after' }
  );
  const recent = { $each: [{ lectureId: lecture._id, date: now }], $slice: -3 };
  await Promise.all([
    User.updateOne({ _id: reservation.teacherId }, {
      $inc: { balance: lecture.price, lecturesGiven: 1 },
      $push: { lastThreeLecturesForTeacher: recent },
    }),
    User.updateOne({ _id: reservation.studentId }, {
      $inc: { balance: -lecture.price, lecturesTaken: 1 },
      $push: { lastThreeLecturesForStudent: recent },
    }),
  ]);

  inBackground(sendInvoice(reservation, lecture));
  return reservation;
}

/** Closes everything whose time has passed. Runs on startup and then every hour. */
async function closeExpired(now = new Date()) {
  await Lecture.updateMany(
    { appointment: { $lt: now }, status: 'available' },
    { $set: { status: 'not-reserved' } }
  );

  const open = await Reservation.find({ status: { $in: ACTIVE } }).populate('lectureId', 'appointment period');
  for (const reservation of open) {
    const lecture = reservation.lectureId;
    if (!lecture) continue;

    if (reservation.status === 'pending' && lecture.appointment < now) {
      // The teacher never answered.
      await Reservation.updateOne(
        { _id: reservation._id, status: 'pending' },
        { $set: { status: 'canceled', cancelledBy: 'system' } }
      );
      await releaseLecture({ _id: reservation._id, lectureId: lecture._id });
      continue;
    }

    const graceOver = now - lectureEnd(lecture) > GRACE_MINUTES * 60000;
    if (reservation.status === 'pending' || !graceOver) continue;

    if (reservation.teacherJoinTime && reservation.studentJoinTime) {
      // Both attended but someone closed the tab instead of leaving the room.
      await settleReservation(reservation._id);
    } else {
      await Reservation.updateOne(
        { _id: reservation._id, status: reservation.status },
        { $set: { status: 'not given' } }
      );
      await Lecture.updateOne({ _id: lecture._id }, { $set: { status: 'not given' } });
    }
  }
}

module.exports = { ACTIVE, committedAmount, releaseLecture, settleReservation, closeExpired, lectureEnd };
