const mongoose = require('mongoose');

module.exports = async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error('MONGODB_URI is not set. See config.env.example.');
  const { connection } = await mongoose.connect(uri);
  console.log(`MongoDB connected to ${connection.host}`);
  return connection;
};
