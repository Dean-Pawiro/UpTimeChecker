import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';

// Looks the user up on every request, so a deleted account or a changed role
// counts at once instead of when the 24-hour token runs out.
async function findUser(req) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  const decoded = scheme === 'Bearer' && token ? verifyToken(token) : null;
  if (!decoded) return null;
  const user = await User.findByPk(decoded.userId, { attributes: ['id', 'email', 'role'] });
  return user && { userId: user.id, email: user.email, role: user.role };
}

export async function authMiddleware(req, res, next) {
  req.user = await findUser(req);
  if (!req.user) {
    return res.status(401).json({ error: 'Please log in again' });
  }
  return next();
}

function requireAdminRole(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  return next();
}

export const adminMiddleware = [authMiddleware, requireAdminRole];

// For public routes that show admins a little more. Never sends a response.
export async function isAdminRequest(req) {
  return (await findUser(req))?.role === 'admin';
}
