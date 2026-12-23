/** Error with an HTTP status, turned into a JSON response by the error handler. */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Reads a query value as a plain string, so `?a[$ne]=1` cannot become a Mongo operator. */
const queryString = (value) => (typeof value === 'string' ? value.trim() : '');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pagination = (query, defaultLimit = 4) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const isPositiveAmount = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

module.exports = { HttpError, queryString, escapeRegex, pagination, isPositiveAmount };
