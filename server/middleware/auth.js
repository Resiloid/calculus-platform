const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'colormath-dev-secret-change-in-production';

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(header.split(' ')[1], JWT_SECRET);
    req.userId   = payload.userId;
    req.username = payload.username;
    next();
  } catch {
    res.status(401).json({ error: 'Token invalid or expired' });
  }
}

module.exports = { requireAuth, JWT_SECRET };
