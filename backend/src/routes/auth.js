import express from 'express';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';
import User from '../models/User.js';
import { isValidEmail } from '../utils/emailFormat.js';

const router = express.Router();

const MIN_PASSWORD_LENGTH = 10;

// Returns an error message, or null when the details are fine.
function validateNewUser({ email, password, name }) {
  if (!email || !password || !name) return 'Email, password, and name are required';
  if (!isValidEmail(email)) return 'Enter a valid email address';
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  return null;
}

// GET /auth/setup - is this a new install without any account yet?
router.get('/setup', async (req, res) => {
  try {
    res.json({ needsSetup: (await User.count()) === 0 });
  } catch (error) {
    console.error('Setup check error:', error);
    res.status(500).json({ error: 'Could not check setup status' });
  }
});

// POST /auth/register - creates the first admin on a new install, then closes.
router.post('/register', async (req, res) => {
  try {
    if ((await User.count()) > 0) {
      return res.status(403).json({ error: 'Registration is closed. Ask an admin for an account.' });
    }

    const { email, password, name } = req.body || {};
    const problem = validateNewUser({ email, password, name });
    if (problem) {
      return res.status(400).json({ error: problem });
    }

    const user = await User.create({
      email,
      password: await hashPassword(password),
      name,
      role: 'admin',
    });

    const token = generateToken(user.id, user.email, user.role);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /auth/users - add a user (admin only)
router.post('/users', adminMiddleware, async (req, res) => {
  try {
    const { email, password, name, role = 'user' } = req.body || {};
    const problem = validateNewUser({ email, password, name });
    if (problem) {
      return res.status(400).json({ error: problem });
    }
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be "user" or "admin"' });
    }
    if (await User.findOne({ where: { email } })) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const user = await User.create({ email, password: await hashPassword(password), name, role });
    res.status(201).json({
      message: 'User added successfully',
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Add user error:', error);
    res.status(500).json({ error: 'Could not add the user' });
  }
});

// POST /auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user.id, user.email, user.role);

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /auth/me (protected route)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /auth/users - Get all users (admin only)
router.get('/users', adminMiddleware, async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'email', 'name', 'role', 'createdAt'],
    });
    
    res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /auth/users/:id/role - Update user role (admin only)
router.put('/users/:id/role', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be "user" or "admin"' });
    }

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
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /auth/users/:id - Delete user (admin only)
router.delete('/users/:id', adminMiddleware, async (req, res) => {
  try {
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
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
