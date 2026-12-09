/**
 * Request logger middleware.
 * Logs timestamp, HTTP method, requested path, response status, and duration.
 * These logs appear directly in local terminal and Render.com server logs.
 */
export function requestLogger(req, res, next) {
  const startTime = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - startTime;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
  });

  next();
}
