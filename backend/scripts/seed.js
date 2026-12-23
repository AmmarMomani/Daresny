// Fills an empty database with example data: npm run seed
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../config.env') });
const mongoose = require('mongoose');
const connectDatabase = require('../src/config/database');
const seedData = require('./seedData');

connectDatabase()
  .then(seedData)
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
