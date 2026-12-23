const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const PDFDocument = require('pdfkit');

const INVOICE_DIR = process.env.INVOICE_DIR || path.join(__dirname, '../../storage/invoices');

/** Draws a one-page invoice and resolves with its file path once it is on disk. */
function createInvoicePdf({ invoiceNumber, title, rows, price }) {
  fs.mkdirSync(INVOICE_DIR, { recursive: true });
  const filePath = path.join(INVOICE_DIR, `${invoiceNumber}.pdf`);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 56 });
    const stream = fs.createWriteStream(filePath);
    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
    doc.on('error', reject);
    doc.pipe(stream);

    const left = 56;
    const right = doc.page.width - 56;
    const line = (y) => doc.moveTo(left, y).lineTo(right, y).lineWidth(0.5).strokeColor('#c3d5e2').stroke();

    doc.font('Helvetica-Bold').fontSize(20).fillColor('#1271b5').text('Daresny', left, 56);
    doc.font('Helvetica').fontSize(10).fillColor('#4d6780')
      .text(invoiceNumber, left, 58, { width: right - left, align: 'right' })
      .text(new Date().toLocaleDateString('en-GB', { dateStyle: 'long' }), { width: right - left, align: 'right' });
    doc.font('Helvetica-Bold').fontSize(24).fillColor('#12304f').text(title, left, 120);

    let y = 176;
    for (const [label, value] of rows) {
      line(y);
      const text = String(value ?? 'N/A');
      doc.font('Helvetica').fontSize(11);
      const height = doc.heightOfString(text, { width: right - left - 150 });
      doc.fillColor('#4d6780').text(label, left, y + 11);
      doc.fillColor('#12304f').text(text, left + 150, y + 11, { width: right - left - 150 });
      y += height + 22;
    }
    doc.rect(left, y, right - left, 48).fill('#e3f1fa');
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#12304f')
      .text('Total', left + 16, y + 17)
      .text(`${price} JOD`, left, y + 17, { width: right - left - 16, align: 'right' });
    doc.end();
  });
}

const newInvoiceNumber = () => `INV-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

module.exports = { createInvoicePdf, newInvoiceNumber };
