const cron = require('node-cron');
const { closeExpired } = require('../services/reservationService');

const run = () => closeExpired().catch((error) => console.error('Hourly cleanup failed:', error));

module.exports = function startJobs() {
  run();
  cron.schedule('0 * * * *', run);
};
