const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Hosts such as Render sit behind one proxy; needed for correct client IPs.
app.set('trust proxy', 1);
app.use(helmet());

const origins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : '*' }));
app.use(express.json({ limit: '100kb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', { skip: (req, res) => res.statusCode < 400 }));
}

app.get('/', (req, res) => res.json({ success: true, message: 'Welcome to the Daresny API' }));

app.use('/api/user', require('./routes/userRoute'));
app.use('/api/lecture', require('./routes/lectureRoute'));
app.use('/api/category', require('./routes/courseCategoryRoute'));
app.use('/api/rating', require('./routes/ratingRoute'));
app.use('/api/student', require('./routes/userAsStudentRoute'));
app.use('/api/teacher', require('./routes/userAsTeacherRoute'));
app.use('/api/reservation', require('./routes/reservationRoute'));
app.use('/api/meeting', require('./routes/meetingRoute'));
app.use('/api/zego', require('./routes/zegoRoute'));
app.use('/api/statistics', require('./routes/statisticsRoute'));
app.use('/api/admin', require('./routes/adminRoute'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
