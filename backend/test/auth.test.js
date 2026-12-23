const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { api, startDatabase, stopDatabase, createUser, PASSWORD } = require('./helpers');
const User = require('../src/models/userModel');

before(startDatabase);
after(stopDatabase);

const signUp = (data) => api().post('/api/user/register')
  .send({ userName: 'New Person', email: 'new@example.com', password: PASSWORD, role: 'student', ...data });

test('registers and logs in, ignoring capital letters in the email', async () => {
  await signUp({ email: 'Mixed@Example.com' }).expect(201);
  await api().post('/api/user/login').send({ email: 'MIXED@example.com', password: PASSWORD }).expect(200);
});

test('nobody can register as an admin', async () => {
  await signUp({ role: 'admin' }).expect(400);
});

test('rejects weak passwords, duplicate emails and query operators', async () => {
  await signUp({ password: 'short' }).expect(400);
  await signUp({ email: 'twice@example.com' }).expect(201);
  await signUp({ email: 'twice@example.com' }).expect(400);
  await api().post('/api/user/login').send({ email: { $ne: null }, password: PASSWORD }).expect(400);
});

test('admin routes are closed to guests, students and teachers', async () => {
  const student = await createUser('student');
  const teacher = await createUser('teacher');
  const admin = await createUser('admin');
  const routes = ['/api/admin/all-users', '/api/admin/users-stats', '/api/statistics/totalUsersCount'];
  for (const url of routes) {
    await api().get(url).expect(401);
    await student.get(url).expect(403);
    await teacher.get(url).expect(403);
    await admin.get(url).expect(200);
  }
  await api().post('/api/category/createCourseCategory').send({ name: 'X', description: 'Y' }).expect(401);
});

test('blocking a user ends their existing session', async () => {
  const admin = await createUser('admin');
  const student = await createUser('student');
  await student.get('/api/student/profileData').expect(200);
  await admin.post('/api/admin/block-user', { userId: student.id }).expect(200);
  await student.get('/api/student/profileData').expect(403);
  await admin.post('/api/admin/unblock-user', { userId: student.id }).expect(200);
  await student.get('/api/student/profileData').expect(200);
});

test('changing the password needs the current one', async () => {
  const user = await createUser('student');
  await user.put('/api/user/editAccountInfo', { password: 'another-password' }).expect(400);
  await user.put('/api/user/editAccountInfo', { password: 'another-password', currentPassword: PASSWORD }).expect(200);
  await api().post('/api/user/login').send({ email: user.email, password: 'another-password' }).expect(200);
});

test('admin user search treats special characters as text', async () => {
  const admin = await createUser('admin');
  const { body } = await admin.get('/api/admin/all-users?search=(').expect(200);
  assert.equal(body.totalUsers, 0);
  assert.ok(await User.countDocuments());
});
