const express = require('express');
const Project = require('../models/Project');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Create a new project (clients only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.accountType !== 'client') {
      return res.status(403).json({ message: 'Only clients can post projects' });
    }

    const { title, description, budgetMin, budgetMax, skillsRequired, location, attachments, deadline } = req.body;

    if (!title || !description || !budgetMin || !budgetMax) {
      return res.status(400).json({ message: 'Missing required project fields' });
    }

    const project = await Project.create({
      client: req.user.id,
      title,
      description,
      budgetMin,
      budgetMax,
      skillsRequired: skillsRequired || [],
      location: location || '',
      attachments: attachments || [],
      deadline: deadline || null,
    });

    res.status(201).json(project);
  } catch (err) {
    console.error('Create project error', err);
    res.status(500).json({ message: 'Failed to create project' });
  }
});

// Get current user's projects
router.get('/my', authMiddleware, async (req, res) => {
  try {
    const projects = await Project.find({ client: req.user.id })
      .populate('client', 'name email')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    console.error('List my projects error', err);
    res.status(500).json({ message: 'Failed to fetch your projects' });
  }
});

// List projects with optional filters
router.get('/', async (req, res) => {
  const { status, skill } = req.query;
  const query = {};

  if (status) query.status = status;
  if (skill) query.skillsRequired = skill;

  try {
    const projects = await Project.find(query)
      .populate('client', 'name email')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    console.error('List projects error', err);
    res.status(500).json({ message: 'Failed to fetch projects' });
  }
});

// Get project by id
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('client', 'name email');
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.json(project);
  } catch (err) {
    console.error('Get project error', err);
    res.status(500).json({ message: 'Failed to fetch project' });
  }
});

// Update project (owner or admin)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.client.toString() !== req.user.id && req.user.accountType !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update project' });
    }

    const updates = ['title', 'description', 'budgetMin', 'budgetMax', 'skillsRequired', 'status', 'location', 'attachments', 'deadline'];
    updates.forEach((field) => {
      if (req.body[field] !== undefined) {
        project[field] = req.body[field];
      }
    });

    await project.save();
    res.json(project);
  } catch (err) {
    console.error('Update project error', err);
    res.status(500).json({ message: 'Failed to update project' });
  }
});

// Delete project
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.client.toString() !== req.user.id && req.user.accountType !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete project' });
    }

    await project.deleteOne();
    res.json({ message: 'Project removed' });
  } catch (err) {
    console.error('Delete project error', err);
    res.status(500).json({ message: 'Failed to delete project' });
  }
});

module.exports = router;


