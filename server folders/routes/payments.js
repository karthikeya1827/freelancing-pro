const express = require('express');
const Payment = require('../models/Payment');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

const buildParticipantFilter = (user) => {
  if (user.accountType === 'admin') {
    return {};
  }

  if (user.accountType === 'freelancer') {
    return { freelancer: user.id };
  }

  if (user.accountType === 'client') {
    return { client: user.id };
  }

  return {
    $or: [{ client: user.id }, { freelancer: user.id }],
  };
};

const populatePayment = (query) =>
  query
    .populate('project', 'title status')
    .populate('application', 'status proposedRate paymentStatus')
    .populate('client', 'name email')
    .populate('freelancer', 'name email');

const buildPaymentQuery = (criteria = {}) => populatePayment(Payment.find(criteria));
const findPaymentById = (id) => populatePayment(Payment.findById(id));

// Admin overview
router.get('/', async (req, res) => {
  if (req.user.accountType !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }

  try {
    const payments = await buildPaymentQuery().sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    console.error('List payments error', err);
    res.status(500).json({ message: 'Failed to fetch payments' });
  }
});

// Payments relevant to the current user (client or freelancer)
router.get('/me', async (req, res) => {
  try {
    const query = buildParticipantFilter(req.user);
    const payments = await buildPaymentQuery(query).sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    console.error('List my payments error', err);
    res.status(500).json({ message: 'Failed to fetch payments' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const payment = await findPaymentById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    const isParticipant =
      payment.client?._id?.toString() === req.user.id ||
      payment.freelancer?._id?.toString() === req.user.id;

    if (!isParticipant && req.user.accountType !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this payment' });
    }

    res.json(payment);
  } catch (err) {
    console.error('Get payment error', err);
    res.status(500).json({ message: 'Failed to fetch payment' });
  }
});

// Confirm payment (Client submits transaction ID)
router.post('/:id/confirm', async (req, res) => {
  try {
    const { transactionId } = req.body;
    if (!transactionId) {
      return res.status(400).json({ message: 'Transaction ID is required' });
    }

    // We might need to find the payment by ID, or create a new one if it doesn't exist yet.
    // In the current flow, we are assuming the payment object exists or we are updating an application status.
    // However, the frontend is calling /payments/:id/confirm where :id is the APPLICATION ID in my mock implementation.
    // Let's adjust to handle Application ID or Payment ID.
    // Ideally, we should create a Payment record if it doesn't exist.

    // BUT, looking at the existing code, Payment is created when status is 'released'.
    // So we should probably create a Payment record here with status 'pending' or 'processing'.

    // For simplicity and to match the existing schema:
    // We will assume the ID passed is the APPLICATION ID (as per frontend logic).
    // We will find the application, check if a payment exists, or create one.

    const Application = require('../models/Application');
    const application = await Application.findById(req.params.id).populate('project');

    if (!application) {
      // Try finding by Payment ID
      const payment = await Payment.findById(req.params.id);
      if (payment) {
        payment.transactionId = transactionId;
        payment.method = 'upi';
        payment.status = 'released'; // Auto-release for demo purposes, or keep pending for verification
        payment.settledAt = new Date();
        await payment.save();
        return res.json(payment);
      }
      return res.status(404).json({ message: 'Application or Payment not found' });
    }

    // It's an application, create a new payment record
    const payment = await Payment.create({
      application: application._id,
      project: application.project._id,
      client: req.user.id,
      freelancer: application.freelancer,
      amount: application.proposedRate,
      method: 'upi',
      transactionId,
      status: 'verification_pending', // Wait for freelancer acknowledgement
    });

    // Update application payment status
    // We keep it as 'pending' or maybe 'processing' until acknowledged.
    // For now, let's leave it as pending or update to a custom status if needed.
    // But to show progress, let's keep it pending but the UI will show "Verification Pending" based on Payment record.

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${application.project._id.toString()}`).emit('application:update', {
        ...application.toObject(),
        paymentStatus: 'pending', // Still pending until acknowledged
        payment: payment, // Include payment details
      });
    }

    res.json(payment);
  } catch (err) {
    console.error('Payment confirm error', err);
    res.status(500).json({ message: 'Failed to confirm payment' });
  }
});

// Acknowledge payment (Freelancer confirms receipt)
router.post('/:id/acknowledge', async (req, res) => {
  try {
    // ID can be Payment ID or Application ID. Let's assume Payment ID for this specific route,
    // but to be consistent with frontend which might pass Application ID, let's handle both or stick to one.
    // The plan said /:id/acknowledge. Let's assume :id is the PAYMENT ID.

    let payment = await Payment.findById(req.params.id).populate('application');

    if (!payment) {
      // If not found, maybe it was an application ID?
      const Application = require('../models/Application');
      const application = await Application.findById(req.params.id);
      if (application) {
        payment = await Payment.findOne({ application: application._id });
      }
    }

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.freelancer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to acknowledge this payment' });
    }

    if (payment.status !== 'verification_pending') {
      return res.status(400).json({ message: 'Payment is not pending verification' });
    }

    payment.status = 'released';
    payment.settledAt = new Date();
    await payment.save();

    // Update application
    const Application = require('../models/Application');
    const application = await Application.findById(payment.application);
    if (application) {
      application.paymentStatus = 'released';
      application.paymentReleasedAt = new Date();
      await application.save();

      // Emit socket event
      const io = req.app.get('io');
      if (io) {
        io.to(`project:${payment.project.toString()}`).emit('application:update', {
          ...application.toObject(),
          paymentStatus: 'released',
          payment: payment
        });
      }
    }

    res.json(payment);
  } catch (err) {
    console.error('Payment acknowledge error', err);
    res.status(500).json({ message: 'Failed to acknowledge payment' });
  }
});

module.exports = router;


