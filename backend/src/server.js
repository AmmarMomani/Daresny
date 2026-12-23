const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../config.env') });

const connectDatabase = require('./config/database');
const app = require('./app');
const startJobs = require('./jobs');

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set. See config.env.example.');
  await connectDatabase();
  startJobs();
  const port = process.env.PORT || 8000;
  app.listen(port, () => console.log(`Server is running on port ${port}`));
}

start().catch((error) => {
  console.error('Could not start the server:', error.message);
  process.exit(1);
});
