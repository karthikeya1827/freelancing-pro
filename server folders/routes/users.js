const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Freelancer = require('../models/Freelancer');
const { generateToken, authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Helper to format user payloads we send back to the client
const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  accountType: user.accountType,
  location: user.location,
  createdAt: user.createdAt,
});

// Register a new user
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, accountType } = req.body;
    const normalizedEmail = (email || '').toLowerCase().trim();

    if (!name || !email || !password || !accountType) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      accountType,
    });

    if (accountType === 'freelancer') {
      await Freelancer.create({ user: user._id });
    }

    const token = generateToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Register error', err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'Email already in use' });
    }
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = (email || '').toLowerCase().trim();

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error', err);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Get current user profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Profile fetch error', err);
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
});

// Update profile (name only for now)
router.put('/me', authMiddleware, async (req, res) => {
  try {
    const { name, location } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name;
    if (location !== undefined) user.location = location;
    await user.save();

    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Profile update error', err);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

module.exports = router;


