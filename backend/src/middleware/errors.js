export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Route not found' });
}

// Express 5 sends errors from async routes here too. Details stay in the server
// log, because database errors can reveal how the system is built.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const isClientError = err.status >= 400 && err.status < 500;
  if (!isClientError) {
    console.error(`${req.method} ${req.path} failed:`, err);
  }
  return res.status(isClientError ? err.status : 500).json({
    error: isClientError ? 'The request could not be read' : 'Something went wrong. Please try again.',
  });
}
