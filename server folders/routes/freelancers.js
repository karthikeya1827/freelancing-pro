const express = require('express');
const Freelancer = require('../models/Freelancer');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// List freelancers with optional skill filter
router.get('/', async (req, res) => {
  const { skill } = req.query;
  const query = skill ? { skills: { $regex: new RegExp(skill, 'i') } } : {};

  try {
    const freelancers = await Freelancer.find(query).populate('user', 'name email accountType');
    res.json(freelancers);
  } catch (err) {
    console.error('List freelancers error', err);
    res.status(500).json({ message: 'Failed to fetch freelancers' });
  }
});

// Get current freelancer profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const profile = await Freelancer.findOne({ user: req.user.id }).populate(
      'user',
      'name email accountType'
    );
    if (!profile) {
      return res.status(404).json({ message: 'Freelancer profile not found' });
    }
    res.json(profile);
  } catch (err) {
    console.error('Get freelancer profile error', err);
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
});

// Update current freelancer profile
router.put('/me', authMiddleware, async (req, res) => {
  try {
    const updates = req.body;
    const profile = await Freelancer.findOneAndUpdate(
      { user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('user', 'name email accountType');

    res.json(profile);
  } catch (err) {
    console.error('Update freelancer profile error', err);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

// Public profile by id
router.get('/:id', async (req, res) => {
  try {
    const profile = await Freelancer.findById(req.params.id).populate(
      'user',
      'name email accountType'
    );
    if (!profile) {
      return res.status(404).json({ message: 'Freelancer not found' });
    }
    res.json(profile);
  } catch (err) {
    console.error('Get freelancer error', err);
    res.status(500).json({ message: 'Failed to fetch freelancer' });
  }
});

module.exports = router;


