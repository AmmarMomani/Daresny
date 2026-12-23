const asyncHandler = require('express-async-handler');
const Reservation = require('../models/reservationModel');
const { settleReservation, lectureEnd } = require('../services/reservationService');
const { generateToken04 } = require('../zego/zegoServerAssistant');
const { HttpError } = require('../utils/http');

const OPEN = ['confirmed', 'in-progress'];
const MINUTE = 60;

/** Finds a reservation that the current user takes part in. The room id is the reservation id. */
const findMine = async (req) => {
  const { reservationId } = req.body;
  if (typeof reservationId !== 'string') throw new HttpError(400, 'Reservation ID is required.');
  const reservation = await Reservation.findById(reservationId).populate('lectureId', 'appointment period title');
  if (!reservation) throw new HttpError(404, 'Reservation not found.');
  if (reservation[`${req.user.role}Id`]?.toString() !== req.user.id) {
    throw new HttpError(403, 'You are not part of this lesson.');
  }
  return reservation;
};

/** POST /api/zego/getToken. Returns a short-lived token for the video room. */
exports.getMeetingToken = asyncHandler(async (req, res) => {
  const reservation = await findMine(req);
  if (!OPEN.includes(reservation.status)) throw new HttpError(409, 'This lesson is not open.');

  const appId = Number(process.env.ZEGO_APP_ID);
  const secret = process.env.ZEGO_SERVER_SECRET;
  if (!appId || !secret) throw new HttpError(503, 'Video lessons are not set up on this server.');

  // Valid until one hour after the lesson ends, and for at least one hour.
  const untilEnd = Math.ceil((lectureEnd(reservation.lectureId) - Date.now()) / 1000);
  const seconds = Math.min(Math.max(untilEnd, 0) + 60 * MINUTE, 24 * 60 * MINUTE);
  const payload = JSON.stringify({
    room_id: reservation.id,
    privilege: { 1: 1, 2: 1 }, // 1: join the room, 2: publish audio and video
    stream_id_list: null,
  });
  res.json({ appId, token: generateToken04(appId, req.user.id, secret, seconds, payload) });
});

/** POST /api/meeting/trackUserJoining */
exports.trackUserJoining = asyncHandler(async (req, res) => {
  await findMine(req);
  const { role } = req.user;
  const reservation = await Reservation.findOneAndUpdate(
    { _id: req.body.reservationId, status: { $in: OPEN } },
    { $set: { status: 'in-progress', [`${role}JoinTime`]: new Date(), [`${role}LeaveTime`]: null } },
    { returnDocument: 'after' }
  );
  if (!reservation) throw new HttpError(409, 'This lesson is not open.');
  res.json({ message: 'User joining tracked successfully', reservation });
});

/** POST /api/meeting/trackUserLeaving. When both people have left, the lesson is completed and paid. */
exports.trackUserLeaving = asyncHandler(async (req, res) => {
  await findMine(req);
  const { role } = req.user;
  const other = role === 'teacher' ? 'student' : 'teacher';

  const reservation = await Reservation.findOneAndUpdate(
    { _id: req.body.reservationId, status: 'in-progress', [`${role}JoinTime`]: { $ne: null } },
    { $set: { [`${role}LeaveTime`]: new Date() } },
    { returnDocument: 'after' }
  );
  if (!reservation) return res.json({ message: 'This lesson is not in progress.', status: 'already_completed' });

  if (!reservation[`${other}LeaveTime`]) {
    return res.json({ message: `Waiting for the ${other} to leave.`, reservation, status: 'in-progress', waitingFor: other });
  }
  const settled = await settleReservation(reservation._id);
  res.json({ message: 'Lesson completed.', reservation: settled || reservation, status: 'completed' });
});
