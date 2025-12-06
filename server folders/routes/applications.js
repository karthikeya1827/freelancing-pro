const express = require('express');
const Application = require('../models/Application');
const Project = require('../models/Project');
const Freelancer = require('../models/Freelancer');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Submit a proposal (Freelancers)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.accountType !== 'freelancer') {
      return res.status(403).json({ message: 'Only freelancers can apply to projects' });
    }

    const { projectId, coverLetter, proposedRate, portfolioLink } = req.body;
    if (!projectId || !coverLetter || !proposedRate) {
      return res.status(400).json({ message: 'Missing required application fields' });
    }

    const freelancer = await Freelancer.findOne({ user: req.user.id });
    if (!freelancer) {
      return res.status(400).json({ message: 'Freelancer profile not found' });
    }

    const project = await Project.findById(projectId);
    if (!project || project.status !== 'open') {
      return res.status(400).json({ message: 'Project not available' });
    }

    const existing = await Application.findOne({ project: projectId, freelancer: freelancer._id });
    if (existing) {
      return res.status(409).json({ message: 'You already applied to this project' });
    }

    const application = await Application.create({
      project: projectId,
      freelancer: freelancer._id,
      coverLetter,
      proposedRate,
      portfolioLink,
      attachments: req.body.attachments || [],
    });

    // Notify client of a new application
    const io = req.app.get('io');
    try {
      const notif = await Notification.create({
        user: project.client,
        type: 'application:new',
        message: `New proposal on "${project.title}"`,
        data: { projectId: project._id, applicationId: application._id },
      });
      if (io) {
        io.to(`user:${project.client.toString()}`).emit('notification', { ...notif.toObject() });
      }
    } catch (e) {
      console.log('Notification error (application:new):', e.message);
    }

    res.status(201).json(application);
  } catch (err) {
    console.error('Create application error', err);
    res.status(500).json({ message: 'Failed to submit application' });
  }
});

// Get applications for a project (client owner)
router.get('/project/:projectId', authMiddleware, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.client.toString() !== req.user.id && req.user.accountType !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view applications' });
    }

    const applications = await Application.find({ project: project._id })
      .populate('freelancer')
      .sort({ createdAt: -1 });

    // Fetch payments for these applications
    const payments = await Payment.find({ project: project._id });

    // Attach payment to application
    const applicationsWithPayment = applications.map(app => {
      const payment = payments.find(p => p.application.toString() === app._id.toString());
      return { ...app.toObject(), payment };
    });

    res.json(applicationsWithPayment);
  } catch (err) {
    console.error('List applications error', err);
    res.status(500).json({ message: 'Failed to fetch applications' });
  }
});

// Get current freelancer applications
router.get('/me', authMiddleware, async (req, res) => {
  try {
    if (req.user.accountType !== 'freelancer') {
      return res.status(403).json({ message: 'Only freelancers can view their applications' });
    }

    const freelancer = await Freelancer.findOne({ user: req.user.id });
    if (!freelancer) {
      return res.status(404).json({ message: 'Freelancer profile not found' });
    }

    const applications = await Application.find({ freelancer: freelancer._id }).populate('project');
    res.json(applications);
  } catch (err) {
    console.error('List my applications error', err);
    res.status(500).json({ message: 'Failed to fetch applications' });
  }
});

// Update application status (clients)
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('project')
      .populate('freelancer');
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (!application.project) {
      return res.status(404).json({ message: 'Associated project not found' });
    }

    if (
      application.project.client.toString() !== req.user.id &&
      req.user.accountType !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized to update application' });
    }

    const { status } = req.body;
    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    application.status = status;
    await application.save();

    const io = req.app.get('io');

    if (status === 'accepted') {
      const project = application.project;
      project.status = 'in_progress';
      project.acceptedApplication = application._id;
      await project.save();

      // Notify freelancer that they were accepted
      try {
        const notif = await Notification.create({
          user: application.freelancer.user,
          type: 'application:accepted',
          message: `Your proposal was accepted for "${project.title}"`,
          data: { projectId: project._id, applicationId: application._id },
        });
        if (io) {
          io.to(`user:${application.freelancer.user.toString()}`).emit('notification', { ...notif.toObject() });
        }
      } catch (e) {
        console.log('Notification error (application:accepted):', e.message);
      }
    } else if (status === 'rejected') {
      try {
        const notif = await Notification.create({
          user: application.freelancer.user,
          type: 'application:rejected',
          message: 'Your proposal was rejected',
          data: { projectId: application.project._id, applicationId: application._id },
        });
        if (io) {
          io.to(`user:${application.freelancer.user.toString()}`).emit('notification', { ...notif.toObject() });
        }
      } catch (e) {
        console.log('Notification error (application:rejected):', e.message);
      }
    }

    if (io) {
      io.to(`project:${application.project._id.toString()}`).emit('application:update', application);
    }

    return res.json(application);
  } catch (err) {
    console.error('Update application status error:', err);
    console.error('Stack:', err.stack);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Failed to update application: ' + err.message });
  }
});

// Submit delivery (Freelancer for accepted application)
router.post('/:id/deliver', authMiddleware, async (req, res) => {
  try {
    if (req.user.accountType !== 'freelancer') {
      return res.status(403).json({ message: 'Only freelancers can submit delivery' });
    }

    const { deliveryLink } = req.body;
    if (!deliveryLink) {
      return res.status(400).json({ message: 'Delivery link required' });
    }

    const application = await Application.findById(req.params.id)
      .populate('project')
      .populate('freelancer');
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'accepted') {
      return res.status(400).json({ message: 'Application not accepted' });
    }

    if (
      !application.project.acceptedApplication ||
      application.project.acceptedApplication.toString() !== application._id.toString()
    ) {
      return res.status(403).json({ message: 'This application is not the accepted one for the project' });
    }

    if (application.freelancer.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to submit delivery for this application' });
    }

    application.deliveryLink = deliveryLink;
    application.submittedAt = new Date();
    await application.save();

    const io = req.app.get('io');
    try {
      const notif = await Notification.create({
        user: application.project.client,
        type: 'delivery:submitted',
        message: 'A delivery has been submitted',
        data: {
          projectId: application.project._id,
          applicationId: application._id,
          deliveryLink,
        },
      });
      if (io) {
        io.to(`user:${application.project.client.toString()}`).emit('notification', { ...notif.toObject() });
        io.to(`project:${application.project._id.toString()}`).emit('delivery', {
          applicationId: application._id,
          deliveryLink,
        });
      }
    } catch (e) {
      console.log('Notification error (delivery:submitted):', e.message);
    }

    return res.json(application);
  } catch (err) {
    console.error('Submit delivery error', err);
    res.status(500).json({ message: 'Failed to submit delivery' });
  }
});

// Client review (feedback and rating)
router.patch('/:id/review', authMiddleware, async (req, res) => {
  try {
    const { clientFeedback, clientRating } = req.body;

    const application = await Application.findById(req.params.id)
      .populate('project')
      .populate('freelancer');
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (
      application.project.client.toString() !== req.user.id &&
      req.user.accountType !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized to review this application' });
    }

    if (clientRating !== undefined) {
      const num = Number(clientRating);
      if (isNaN(num) || num < 1 || num > 5) {
        return res.status(400).json({ message: 'clientRating must be between 1 and 5' });
      }
      application.clientRating = num;
    }

    if (clientFeedback !== undefined) {
      application.clientFeedback = clientFeedback;
    }

    // Optionally mark project as completed when review is provided for accepted application
    if (
      application.status === 'accepted' &&
      application.project.acceptedApplication &&
      application.project.acceptedApplication.toString() === application._id.toString()
    ) {
      application.project.status = 'completed';
      await application.project.save();
    }

    await application.save();

    const io = req.app.get('io');
    try {
      const notif = await Notification.create({
        user: application.freelancer.user,
        type: 'delivery:reviewed',
        message: 'Your delivery was reviewed',
        data: {
          projectId: application.project._id,
          applicationId: application._id,
          clientRating: application.clientRating,
        },
      });
      if (io) {
        io.to(`user:${application.freelancer.user.toString()}`).emit('notification', { ...notif.toObject() });
      }
    } catch (e) {
      console.log('Notification error (delivery:reviewed):', e.message);
    }

    if (io) {
      io.to(`project:${application.project._id.toString()}`).emit('application:update', application);
    }

    return res.json(application);
  } catch (err) {
    console.error('Review application error:', err);
    console.error('Stack:', err.stack);
    res.status(500).json({ message: 'Failed to review application: ' + err.message });
  }
});

// Update payment status (clients/admin)
router.patch('/:id/payment', authMiddleware, async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    if (!['pending', 'released', 'disputed'].includes(paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status' });
    }

    const application = await Application.findById(req.params.id).populate('project').populate('freelancer');
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (
      application.project.client.toString() !== req.user.id &&
      req.user.accountType !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized to update payment status' });
    }

    application.paymentStatus = paymentStatus;
    application.paymentReleasedAt = paymentStatus === 'released' ? new Date() : null;
    await application.save();

    const amount = application.proposedRate || 0;
    let payment = await Payment.findOne({ application: application._id });

    if (!payment) {
      payment = await Payment.create({
        application: application._id,
        project: application.project._id,
        client: application.project.client,
        freelancer: application.freelancer.user,
        amount,
        method: 'manual',
        status: paymentStatus,
        reference: `PAY-${Date.now()}`,
        settledAt: paymentStatus === 'released' ? new Date() : null,
      });
    } else {
      payment.status = paymentStatus;
      payment.amount = amount;
      if (!payment.reference) {
        payment.reference = `PAY-${Date.now()}`;
      }
      payment.settledAt = paymentStatus === 'released' ? new Date() : null;
      await payment.save();
    }

    const io = req.app.get('io');
    try {
      const notif = await Notification.create({
        user: application.freelancer.user,
        type: 'payment:update',
        message: `Payment status updated to ${paymentStatus}`,
        data: {
          projectId: application.project._id,
          applicationId: application._id,
          paymentStatus,
        },
      });
      if (io) {
        io.to(`user:${application.freelancer.user.toString()}`).emit('notification', { ...notif.toObject() });
      }
    } catch (e) {
      console.log('Notification error (payment:update):', e.message);
    }

    if (io) {
      io.to(`project:${application.project._id.toString()}`).emit('application:update', application);
    }

    res.json(application);
  } catch (err) {
    console.error('Payment status update error:', err);
    console.error('Stack:', err.stack);
    res.status(500).json({ message: 'Failed to update payment status: ' + err.message });
  }
});

module.exports = router;


