/**
 * CORS middleware so the Vue.js front-end (localhost or GitHub Pages)
 * can call the Express API using fetch().
 */
export function corsMiddleware(allowedOrigins = ['*']) {
  return (req, res, next) => {
    const requestOrigin = req.headers.origin;

    if (allowedOrigins.includes('*')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Vary', 'Origin');
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Respond immediately to browser preflight (OPTIONS) requests
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    next();
  };
}
