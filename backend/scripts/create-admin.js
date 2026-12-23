// Creates an admin account: ADMIN_PASSWORD=... npm run create-admin -- <email> [name]
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../config.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDatabase = require('../src/config/database');
const User = require('../src/models/userModel');

async function createAdmin() {
  const [email, userName = 'Admin'] = process.argv.slice(2);
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    throw new Error('Usage: set ADMIN_PASSWORD (8 or more characters), then run: npm run create-admin -- <email> [name]');
  }
  await connectDatabase();
  if (await User.exists({ email: email.toLowerCase() })) throw new Error('An account with this email already exists.');
  await User.create({ email: email.toLowerCase(), userName, role: 'admin', password: await bcrypt.hash(password, 10) });
  console.log(`Admin account created for ${email.toLowerCase()}`);
}

createAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
