// Tests always run against a temporary in-memory database, never a configured one.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.INVOICE_DIR = require('path').join(require('os').tmpdir(), 'daresny-test-invoices');
process.env.ZEGO_APP_ID = '123456';
process.env.ZEGO_SERVER_SECRET = 'a'.repeat(32);
delete process.env.EMAIL_FROM;
delete process.env.EMAIL_PASS;
delete process.env.MONGODB_URI;

const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const User = require('../src/models/userModel');
const Category = require('../src/models/courseCategoryModel');

const PASSWORD = 'password123';
let mongo;
let count = 0;

exports.PASSWORD = PASSWORD;
exports.api = () => request(app);

exports.startDatabase = async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.connection.syncIndexes();
};
exports.stopDatabase = async () => {
  await mongoose.disconnect();
  await mongo.stop();
};

/** Creates a user and returns helpers that send authenticated requests. */
exports.createUser = async (role, extra = {}) => {
  count += 1;
  const email = `${role}${count}@example.com`;
  const user = await User.create({
    userName: `${role} ${count}`, email, role, password: await bcrypt.hash(PASSWORD, 4), ...extra,
  });
  const { body } = await request(app).post('/api/user/login').send({ email, password: PASSWORD });
  const call = (method) => (url, data) =>
    request(app)[method](url).set('Authorization', `Bearer ${body.token}`).send(data);
  return {
    id: user.id, email, token: body.token, get: call('get'), post: call('post'), put: call('put'),
    reload: () => User.findById(user.id),
  };
};

exports.createLecture = async (teacher, extra = {}) => {
  const category = (await Category.findOne()) || (await Category.create({ name: 'Mathematics', description: 'Numbers' }));
  const { body } = await teacher.post('/api/lecture/createLecture', {
    title: 'Limits', course: 'Calculus', description: 'An introduction', courseType: 'university',
    price: 20, period: 60, category: category.id, appointment: new Date(Date.now() + 86400000).toISOString(),
    ...extra,
  }).expect(201);
  return body.data;
};
