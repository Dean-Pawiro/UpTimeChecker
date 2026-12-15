import express from 'express';
import {
  comparePassword, DUMMY_HASH, hashPassword, needsRehash,
} from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';
import User from '../models/User.js';
import { loginLimit, publicLimit, visitorKey } from '../middleware/rateLimits.js';
import { validateBody } from '../middleware/validate.js';
import {
  attemptKeyFor, BLOCK_MS, clearFailures, startAttempt,
} from '../services/loginGuard.js';
import { formatDuration } from '../utils/emailFormat.js';
import {
  firstAdminSchema, loginSchema, newUserSchema, userRoleSchema,
} from '../utils/schemas.js';

const router = express.Router();

const publicUser = ({ id, email, name, role }) => ({ id, email, name, role });

// GET /auth/setup - is this a new install without any account yet?
router.get('/setup', publicLimit, async (req, res) => {
  res.json({ needsSetup: (await User.count()) === 0 });
});

// POST /auth/register - creates the first admin on a new install, then closes.
router.post('/register', publicLimit, validateBody(firstAdminSchema), async (req, res) => {
  if ((await User.count()) > 0) {
    return res.status(403).json({ error: 'Registration is closed. Ask an admin for an account.' });
  }

  const { email, password, name } = req.body;
  const user = await User.create({
    email,
    password: await hashPassword(password),
    name,
    role: 'admin',
  });

  const token = generateToken(user.id);

  res.status(201).json({
    message: 'User registered successfully',
    token,
    user: publicUser(user)
  });
});

// POST /auth/users - add a user (admin only)
router.post('/users', adminMiddleware, validateBody(newUserSchema), async (req, res) => {
  const { email, password, name, role } = req.body;
  if (await User.findOne({ where: { email } })) {
    return res.status(409).json({ error: 'User already exists' });
  }

  const user = await User.create({ email, password: await hashPassword(password), name, role });
  res.status(201).json({
    message: 'User added successfully',
    user: publicUser(user)
  });
});

// POST /auth/login
function sendBlocked(res, blockMs) {
  res.set('Retry-After', String(Math.ceil(blockMs / 1000)));
  return res.status(429).json({
    error: `Too many wrong passwords. Try again in ${formatDuration(blockMs)}.`,
  });
}

router.post('/login', loginLimit, validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ where: { email } });
  // By id, because the database finds one account under several spellings. An
  // unknown email is limited too, so the answers do not reveal who has an account.
  const account = user ? `user:${user.id}` : email.toLowerCase();
  const attemptKey = attemptKeyFor(visitorKey(req), account);
  const { blockMs, attemptsLeft } = await startAttempt(attemptKey);
  if (blockMs) return sendBlocked(res, blockMs);

  const isPasswordValid = await comparePassword(password, user?.password ?? DUMMY_HASH);
  if (!user || !isPasswordValid) {
    if (attemptsLeft === 0) return sendBlocked(res, BLOCK_MS);
    return res.status(401).json({
      error: `Wrong email or password. ${attemptsLeft} ${attemptsLeft === 1 ? 'attempt' : 'attempts'} left.`,
    });
  }
  await clearFailures(attemptKey);

  if (needsRehash(user.password)) {
    await user.update({ password: await hashPassword(password) });
  }

  return res.json({
    message: 'Login successful',
    token: generateToken(user.id),
    user: publicUser(user),
  });
});

// GET /auth/me (protected route)
router.get('/me', authMiddleware, async (req, res) => {
  const user = await User.findByPk(req.user.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    user: publicUser(user)
  });
});

// GET /auth/users - Get all users (admin only)
router.get('/users', adminMiddleware, async (req, res) => {
  const users = await User.findAll({
    attributes: ['id', 'email', 'name', 'role', 'createdAt'],
  });
  
  res.json({ users });
});

// PUT /auth/users/:id/role - Update user role (admin only)
router.put('/users/:id/role', adminMiddleware, validateBody(userRoleSchema), async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  const user = await User.findByPk(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.role === 'admin' && role !== 'admin') {
    const adminCount = await User.count({ where: { role: 'admin' } });
    if (adminCount <= 1) {
      return res.status(403).json({ error: 'Cannot remove the last admin account' });
    }
  }

  user.role = role;
  await user.save();

  res.json({
    message: 'User role updated successfully',
    user: publicUser(user)
  });
});

// DELETE /auth/users/:id - Delete user (admin only)
router.delete('/users/:id', adminMiddleware, async (req, res) => {
  const { id } = req.params;

  const user = await User.findByPk(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.role === 'admin') {
    const adminCount = await User.count({ where: { role: 'admin' } });
    if (adminCount <= 1) {
      return res.status(403).json({ error: 'Cannot delete the last admin account' });
    }
  }

  await user.destroy();

  res.json({ message: 'User deleted successfully' });
});

export default router;
