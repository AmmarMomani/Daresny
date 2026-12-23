const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { api, startDatabase, stopDatabase, createUser, createLecture } = require('./helpers');
const Lecture = require('../src/models/lectureModel');
const Reservation = require('../src/models/reservationModel');
const { closeExpired } = require('../src/services/reservationService');

let teacher;
before(async () => {
  await startDatabase();
  teacher = await createUser('teacher');
});
after(stopDatabase);

const reserve = async (student, lecture) =>
  (await student.post('/api/reservation/addNewReservation', { lectureId: lecture._id }).expect(201)).body.reservation;
const confirm = (reservation, status = 'confirmed') =>
  teacher.post('/api/reservation/confirmationReservation', { reservationId: reservation._id, status });
const lectureStatus = async (lecture) => (await Lecture.findById(lecture._id)).status;
const richStudent = () => createUser('student', { balance: 100 });

test('a full lesson: book, confirm, attend, pay once and rate', async () => {
  const student = await richStudent();
  const stranger = await richStudent();
  const lecture = await createLecture(teacher);
  const reservation = await reserve(student, lecture);
  const body = { reservationId: reservation._id };

  await student.post('/api/meeting/trackUserJoining', body).expect(409); // not confirmed yet
  await confirm(reservation).expect(200);

  await stranger.post('/api/zego/getToken', body).expect(403);
  await stranger.post('/api/meeting/trackUserLeaving', body).expect(403);
  const { body: room } = await student.post('/api/zego/getToken', body).expect(200);
  assert.match(room.token, /^04/);

  await student.post('/api/rating/addRating', { ...body, rating: 4 }).expect(409); // not attended yet
  await student.post('/api/meeting/trackUserJoining', body).expect(200);
  await teacher.post('/api/meeting/trackUserJoining', body).expect(200);

  // Both leave at the same time, twice: the payment must still happen once.
  await Promise.all([student, teacher, student, teacher].map((u) => u.post('/api/meeting/trackUserLeaving', body)));
  assert.equal((await student.reload()).balance, 80);
  assert.equal((await teacher.reload()).balance, 20);
  assert.equal(await lectureStatus(lecture), 'completed');

  await student.post('/api/rating/addRating', { ...body, rating: 4, review: 'Good' }).expect(201);
  await student.post('/api/rating/addRating', { ...body, rating: 1 }).expect(400);
  assert.equal((await teacher.reload()).avarigeRatingIfTeacher, 4);
  await student.post('/api/reservation/cancelReservation', body).expect(409);
});

test('only one of two students can book the same lesson', async () => {
  const [a, b] = [await richStudent(), await richStudent()];
  const lecture = await createLecture(teacher);
  const results = await Promise.all([a, b].map((s) => s.post('/api/reservation/addNewReservation', { lectureId: lecture._id })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);
});

test('booked lessons count against the balance', async () => {
  const student = await createUser('student', { balance: 30 });
  await reserve(student, await createLecture(teacher));
  await student.post('/api/reservation/addNewReservation', { lectureId: (await createLecture(teacher))._id }).expect(400);
});

test('canceling or rejecting puts the lesson back on the timetable', async () => {
  const student = await richStudent();
  const lecture = await createLecture(teacher);

  const first = await reserve(student, lecture);
  assert.equal(await lectureStatus(lecture), 'reserved');
  await student.post('/api/reservation/cancelReservation', { reservationId: first._id }).expect(200);
  assert.equal(await lectureStatus(lecture), 'available');

  const second = await reserve(student, lecture);
  await confirm(second, 'rejected').expect(200);
  assert.equal(await lectureStatus(lecture), 'available');
});

test('the hourly cleanup closes unanswered, missed and abandoned lessons', async () => {
  const student = await createUser('student', { balance: 60 });
  const lessons = [];
  for (const state of ['pending', 'missed', 'abandoned']) {
    const lecture = await createLecture(teacher);
    const reservation = await reserve(student, lecture);
    if (state !== 'pending') await confirm(reservation).expect(200);
    if (state === 'abandoned') {
      for (const user of [student, teacher]) {
        await user.post('/api/meeting/trackUserJoining', { reservationId: reservation._id }).expect(200);
      }
    }
    lessons.push(reservation);
  }
  await closeExpired(new Date(Date.now() + 2 * 86400000));
  const statuses = [];
  for (const { _id } of lessons) statuses.push((await Reservation.findById(_id)).status);
  assert.deepEqual(statuses, ['canceled', 'not given', 'completed']);
  assert.equal((await student.reload()).balance, 40);
});

test('browsing is public, hides emails and validates input', async () => {
  await createLecture(teacher, { title: 'Special (topic)' });
  const { body } = await api().get('/api/lecture/getAllLecturesWithFilter?search=(topic').expect(200);
  assert.equal(body.length, 1);
  assert.equal(body.data[0].teacher.email, undefined);
  const teachers = await api().get('/api/student/getTeachers').expect(200);
  assert.equal(teachers.body.data[0].email, undefined);
  await api().get('/api/lecture/getAllLecturesWithFilter?category[$ne]=x').expect(200);
  await api().get('/api/lecture/getLectureById/not-an-id').expect(400);
  await teacher.post('/api/lecture/createLecture', { title: 'Past', appointment: '2020-01-01' }).expect(400);
});

test('a teacher cannot withdraw more than the balance', async () => {
  const rich = await createUser('teacher', { balance: 50 });
  const results = await Promise.all([1, 2].map(() => rich.post('/api/teacher/withdrawBalance', { amount: 40 })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  assert.equal((await rich.reload()).balance, 10);
});
