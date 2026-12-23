const User = require('../models/userModel');
const Invoice = require('../models/invoiceModel');
const { sendEmail } = require('./emailService');
const { createInvoicePdf, newInvoiceNumber } = require('./invoiceService');

const loadPeople = async (reservation) => {
  const [teacher, student] = await Promise.all([
    User.findById(reservation.teacherId).select('userName email'),
    User.findById(reservation.studentId).select('userName email'),
  ]);
  return { teacher, student };
};

const lessonRows = (lecture) => [
  ['Lesson', lecture.title],
  ['Course', lecture.course],
  ['Time', `${new Date(lecture.appointment).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Amman' })} (Amman)`],
  ['Price', `${lecture.price} JOD`],
];

async function notifyReservationRequested(reservation, lecture) {
  const { teacher, student } = await loadPeople(reservation);
  if (!teacher || !student) return;
  await sendEmail({
    to: teacher.email,
    subject: `New lesson request: ${lecture.title}`,
    heading: `${student.userName} wants to book your lesson`,
    intro: 'Open your dashboard to accept or decline the request.',
    rows: [...lessonRows(lecture), ['Student', `${student.userName} (${student.email})`]],
  });
}

async function notifyReservationConfirmed(reservation, lecture) {
  const { teacher, student } = await loadPeople(reservation);
  if (!teacher || !student) return;
  await sendEmail({
    to: student.email,
    subject: `Lesson confirmed: ${lecture.title}`,
    heading: 'Your lesson is confirmed',
    intro: `${teacher.userName} accepted your request. You pay when the lesson is completed.`,
    rows: [...lessonRows(lecture), ['Teacher', teacher.userName]],
  });
}

/** Creates the invoice for a completed lesson and emails it to both people. */
async function sendInvoice(reservation, lecture) {
  const { teacher, student } = await loadPeople(reservation);
  if (!teacher || !student) return;

  const invoiceNumber = newInvoiceNumber();
  const rows = [
    ...lessonRows(lecture).slice(0, 3),
    ['Teacher', `${teacher.userName} (${teacher.email})`],
    ['Student', `${student.userName} (${student.email})`],
  ];
  const pdfPath = await createInvoicePdf({ invoiceNumber, title: 'Lesson invoice', rows, price: lecture.price });
  await Invoice.create({
    invoiceNumber,
    teacher: teacher._id,
    student: student._id,
    reservation: reservation._id,
    course: lecture.course,
    lectureTitle: lecture.title,
    price: lecture.price,
    pdfPath,
  });

  const attachments = [{ filename: `${invoiceNumber}.pdf`, path: pdfPath }];
  await Promise.all([
    sendEmail({
      to: teacher.email,
      subject: `Payment received: ${lecture.title}`,
      heading: `You earned ${lecture.price} JOD`,
      intro: `The amount for your lesson with ${student.userName} was added to your balance.`,
      rows: lessonRows(lecture),
      attachments,
    }),
    sendEmail({
      to: student.email,
      subject: `Receipt: ${lecture.title}`,
      heading: 'Your lesson is complete',
      intro: `${lecture.price} JOD was taken from your balance. The invoice is attached.`,
      rows: lessonRows(lecture),
      attachments,
    }),
  ]);
}

/** Runs a notification without delaying or failing the request that triggered it. */
const inBackground = (promise) =>
  promise.catch((error) => console.error('Notification failed:', error.message));

module.exports = { notifyReservationRequested, notifyReservationConfirmed, sendInvoice, inBackground };
