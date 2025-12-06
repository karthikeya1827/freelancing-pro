const express = require('express');
const Chat = require('../models/Chat');
const Project = require('../models/Project');
const Application = require('../models/Application');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const isAuthorizedForProjectChat = async (user, project) => {
  if (!project) return false;
  if (user.accountType === 'admin') return true;
  if (project.client.toString() === user.id) return true;
  if (project.acceptedApplication) {
    const app = await Application.findById(project.acceptedApplication).populate('freelancer');
    if (app && app.freelancer && app.freelancer.user && app.freelancer.user.toString() === user.id) {
      return true;
    }
  }
  return false;
};

// Fetch chat history for a project (authorized participants only)
router.get('/:projectId', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const allowed = await isAuthorizedForProjectChat(req.user, project);
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to view chat for this project' });
    }

    const chat = await Chat.findOne({ project: req.params.projectId })
      .populate('messages.sender', 'name');
    if (!chat) {
      return res.json({ project: req.params.projectId, messages: [] });
    }
    res.json(chat);
  } catch (err) {
    console.error('Get chat error', err);
    res.status(500).json({ message: 'Failed to load chat' });
  }
});

// Send message in project chat (authorized participants only)
router.post('/:projectId', authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ message: 'Message content required' });
    }

    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const allowed = await isAuthorizedForProjectChat(req.user, project);
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to send messages in this project chat' });
    }

    let chat = await Chat.findOne({ project: project._id });
    if (!chat) {
      // Include client and accepted freelancer (if present) as initial participants
      const participants = [project.client];
      if (project.acceptedApplication) {
        const app = await Application.findById(project.acceptedApplication).populate('freelancer');
        if (app && app.freelancer && app.freelancer.user) {
          participants.push(app.freelancer.user);
        }
      }
      chat = await Chat.create({ project: project._id, participants });
    }

    const message = {
      sender: req.user.id,
      content,
      createdAt: new Date(),
    };

    chat.messages.push(message);
    if (!chat.participants.map((p) => p.toString()).includes(req.user.id)) {
      chat.participants.push(req.user.id);
    }
    await chat.save();

    // Emit to project room for real-time updates
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${project._id.toString()}`).emit('chat:message', {
        projectId: project._id,
        message,
      });
    }

    res.status(201).json(message);
  } catch (err) {
    console.error('Send chat message error', err);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

module.exports = router;


