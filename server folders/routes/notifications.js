const express = require('express');
const Notification = require('../models/Notification');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// List notifications for current user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 });
    res.json(notifications);
  } catch (err) {
    console.error('List notifications error', err);
    res.status(500).json({ message: 'Failed to load notifications' });
  }
});

// Mark a single notification as read
router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    const notif = await Notification.findById(req.params.id);
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    if (notif.user.toString() !== req.user.id && req.user.accountType !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    notif.read = true;
    await notif.save();
    res.json(notif);
  } catch (err) {
    console.error('Mark notification read error', err);
    res.status(500).json({ message: 'Failed to mark as read' });
  }
});

// Mark all notifications as read for current user
router.patch('/read-all', authMiddleware, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id, read: false }, { $set: { read: true } });
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('Mark all notifications read error', err);
    res.status(500).json({ message: 'Failed to mark all as read' });
  }
});

module.exports = router;