const bcrypt = require('bcryptjs');
const User = require('../src/models/userModel');
const Category = require('../src/models/courseCategoryModel');
const Lecture = require('../src/models/lectureModel');
const Reservation = require('../src/models/reservationModel');
const Rating = require('../src/models/ratingModel');

const PASSWORD = 'daresny123';

const at = (days, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

/** Fills an empty database with example people and lessons. */
module.exports = async function seedData() {
  if (await User.estimatedDocumentCount()) {
    throw new Error('The database already has users. Seeding only works on an empty database.');
  }
  const password = await bcrypt.hash(PASSWORD, 10);
  const [math, physics, programming, english, chemistry] = await Category.create([
    { name: 'Mathematics', description: 'Algebra, calculus, statistics and geometry' },
    { name: 'Physics', description: 'Mechanics, electricity and waves' },
    { name: 'Programming', description: 'Web development, algorithms and data structures' },
    { name: 'English', description: 'Conversation, grammar and exam preparation' },
    { name: 'Chemistry', description: 'General, organic and analytical chemistry' },
  ]);

  const person = (userName, role, extra = {}) => ({
    userName, role, password, email: `${userName.split(' ')[0].toLowerCase()}@example.com`, ...extra,
  });
  const [, student, , lina, omar, rania, yousef] = await User.create([
    person('Admin User', 'admin'),
    person('Sami Haddad', 'student', { balance: 120, lecturesTaken: 1 }),
    person('Noor Saleh', 'student', { balance: 40 }),
    person('Lina Khoury', 'teacher', { balance: 15, lecturesGiven: 1 }),
    person('Omar Nasser', 'teacher'),
    person('Rania Aziz', 'teacher'),
    person('Yousef Darwish', 'teacher'),
  ], { ordered: true });

  const lesson = (teacher, category, course, title, courseType, price, appointment, period, description) => ({
    teacher: teacher._id, category: category._id, course, title, courseType, price, appointment, period, description,
  });
  const lectures = await Lecture.create([
    lesson(lina, math, 'Calculus 1', 'Limits and continuity', 'university', 15, at(1, 16), 60, 'We work through the limit laws, then solve past exam questions together.'),
    lesson(lina, math, 'Calculus 1', 'Derivatives step by step', 'university', 15, at(3, 17), 90, 'Product, quotient and chain rules with plenty of practice.'),
    lesson(lina, math, 'Tawjihi maths', 'Solving quadratic equations', 'school', 10, at(4, 15), 60, 'Factoring, completing the square and the general formula.'),
    lesson(omar, physics, 'General physics', 'Newton’s laws in practice', 'school', 12, at(2, 18), 60, 'Free-body diagrams and how to choose the right equation.'),
    lesson(omar, physics, 'Physics 2', 'Electric fields and potential', 'university', 18, at(5, 17, 30), 90, 'A visual introduction before moving to Gauss’s law.'),
    lesson(rania, programming, 'Web development', 'Your first React component', 'university', 20, at(1, 19), 90, 'Bring a laptop with Node.js installed. We build a small app together.'),
    lesson(rania, programming, 'Data structures', 'Linked lists and trees', 'university', 20, at(4, 18, 30), 90, 'Draw them, code them, then solve two interview questions.'),
    lesson(yousef, english, 'IELTS speaking', 'Speaking test practice', 'university', 14, at(2, 15), 60, 'A full mock speaking test with feedback on every part.'),
    lesson(yousef, english, 'Conversation', 'Everyday English for beginners', 'school', 8, at(6, 16), 60, 'Relaxed conversation practice. No preparation needed.'),
    lesson(omar, chemistry, 'General chemistry', 'Balancing chemical equations', 'school', 10, at(3, 15), 60, 'A reliable method that works for every equation.'),
  ]);

  const past = await Lecture.create({
    ...lesson(lina, math, 'Algebra', 'Matrices for beginners', 'university', 15, at(-3, 17), 60, 'Matrix operations and determinants.'),
    status: 'completed', student: student._id, rate: 5, comments: ['Very clear and patient.'],
  });
  const done = await Reservation.create({
    studentId: student._id, teacherId: lina._id, lectureId: past._id, status: 'completed',
    studentJoinTime: at(-3, 17), teacherJoinTime: at(-3, 17), studentLeaveTime: at(-3, 18), teacherLeaveTime: at(-3, 18), completedTime: at(-3, 18),
  });
  await Rating.create({
    teacherId: lina._id, studentId: student._id, lectureId: past._id, reservationId: done._id, rating: 5, review: 'Very clear and patient.',
  });
  const recent = [{ lectureId: past._id, date: at(-3, 18) }];
  await User.updateOne({ _id: lina._id }, { avarigeRatingIfTeacher: 5, ratingTimesIfTeacher: 1, lastThreeLecturesForTeacher: recent });
  await User.updateOne({ _id: student._id }, { lastThreeLecturesForStudent: recent });

  // One request waiting for an answer and one confirmed lesson.
  for (const [lecture, status] of [[lectures[1], 'pending'], [lectures[3], 'confirmed']]) {
    const reservation = await Reservation.create({
      studentId: student._id, teacherId: lecture.teacher, lectureId: lecture._id, status,
    });
    await Lecture.updateOne({ _id: lecture._id }, { status: 'reserved', reservationId: [reservation._id] });
  }

  console.log(`\nExample accounts (password: ${PASSWORD})
  admin@example.com   admin
  sami@example.com    student
  lina@example.com    teacher\n`);
};
