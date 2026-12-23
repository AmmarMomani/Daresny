const mongoose = require('mongoose');

const invoicesSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true },
  course: { type: String, required: true },   // the name of course 
  lectureTitle: { type: String, required: true },
  price: { type: Number, required: true },
  pdfPath: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const invoices = mongoose.model('Invoices', invoicesSchema);

module.exports = invoices;