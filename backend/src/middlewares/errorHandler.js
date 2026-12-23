exports.notFound = (req, res) => {
  res.status(404).json({ success: false, message: `No route for ${req.method} ${req.path}` });
};

// Express recognises error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path === '_id' ? 'id' : err.path}.`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'This record already exists.';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server.';
  }
  res.status(status).json({ success: false, message });
};
