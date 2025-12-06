const express = require('express');
const User = require('../models/User');
const Project = require('../models/Project');
const Application = require('../models/Application');
const Freelancer = require('../models/Freelancer');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Guard: only admin users may access these routes
router.use(authMiddleware, (req, res, next) => {
  if (req.user.accountType !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }
  next();
});

// High-level stats
router.get('/stats', async (req, res) => {
  try {
    const [users, projects, applications, freelancers] = await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      Application.countDocuments(),
      Freelancer.countDocuments(),
    ]);

    res.json({ users, projects, applications, freelancers });
  } catch (err) {
    console.error('Admin stats error', err);
    res.status(500).json({ message: 'Failed to load stats' });
  }
});

// List all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error('Admin users list error', err);
    res.status(500).json({ message: 'Failed to load users' });
  }
});

// Update a user's role (client/freelancer/admin)
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { accountType } = req.body;
    if (!['client', 'freelancer', 'admin'].includes(accountType)) {
      return res.status(400).json({ message: 'Invalid account type' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { accountType },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    console.error('Admin update role error', err);
    res.status(500).json({ message: 'Failed to update role' });
  }
});

// List all projects
router.get('/projects', async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('client', 'name email')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    console.error('Admin projects list error', err);
    res.status(500).json({ message: 'Failed to load projects' });
  }
});

// List all applications
router.get('/applications', async (req, res) => {
  try {
    const applications = await Application.find()
      .populate('project')
      .populate('freelancer')
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (err) {
    console.error('Admin applications list error', err);
    res.status(500).json({ message: 'Failed to load applications' });
  }
});

// Delete a user (and optionally related data in future)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('Admin delete user error', err);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

// List disputed applications
router.get('/disputes', async (req, res) => {
  try {
    const disputes = await Application.find({ paymentStatus: 'disputed' })
      .populate('project')
      .populate('freelancer')
      .sort({ updatedAt: -1 });
    res.json(disputes);
  } catch (err) {
    console.error('Admin disputes list error', err);
    res.status(500).json({ message: 'Failed to load disputes' });
  }
});

// Resolve a dispute
router.patch('/disputes/:id/resolve', async (req, res) => {
  try {
    const { resolution } = req.body; // 'release' or 'cancel'
    if (!['release', 'cancel'].includes(resolution)) {
      return res.status(400).json({ message: 'Invalid resolution action' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (resolution === 'release') {
      application.paymentStatus = 'released';
      application.paymentReleasedAt = new Date();
      // Also update the Payment record if it exists
      const Payment = require('../models/Payment');
      await Payment.findOneAndUpdate(
        { application: application._id },
        { status: 'released', settledAt: new Date() }
      );
    } else {
      application.paymentStatus = 'cancelled'; // Or revert to 'pending' if preferred, but 'cancelled' implies refund/void
      // Also update Payment record
      const Payment = require('../models/Payment');
      await Payment.findOneAndUpdate(
        { application: application._id },
        { status: 'failed' } // Mark payment as failed/cancelled
      );
    }

    await application.save();
    res.json(application);
  } catch (err) {
    console.error('Admin resolve dispute error', err);
    res.status(500).json({ message: 'Failed to resolve dispute' });
  }
});

module.exports = router;


