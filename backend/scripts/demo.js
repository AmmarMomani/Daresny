// Runs the API with a temporary in-memory database and example data: npm run demo
// Nothing is saved, no config.env is needed and no email is sent.
const { randomBytes } = require('crypto');
const { MongoMemoryServer } = require('mongodb-memory-server-core');

async function demo() {
  process.env.NODE_ENV ||= 'development';
  process.env.JWT_SECRET ||= randomBytes(32).toString('hex');
  const port = process.env.PORT || 8000;

  console.log('Starting a temporary database. The first run downloads MongoDB and can take a few minutes.');
  const mongo = await MongoMemoryServer.create();
  await require('../src/config/database')(mongo.getUri('daresny-demo'));
  await require('./seedData')();
  require('../src/jobs')();
  require('../src/app').listen(port, () => console.log(`Demo API is running on http://localhost:${port}`));

  process.on('SIGINT', () => mongo.stop().finally(() => process.exit(0)));
}

demo().catch((error) => {
  console.error(error);
  process.exit(1);
});
