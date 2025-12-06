const mongoose = require('mongoose');

const ApplicationSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Freelancer',
      required: true,
    },
    coverLetter: {
      type: String,
      required: true,
    },
    proposedRate: {
      type: Number,
      required: true,
    },
    portfolioLink: {
      type: String,
      trim: true,
    },
    // Workflow status of the bid
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    // Delivery submission by freelancer (URL to deliverable or repo)
    deliveryLink: {
      type: String,
      trim: true,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    // Client feedback and rating upon review
    clientFeedback: {
      type: String,
      trim: true,
      default: null,
    },
    clientRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'released', 'disputed'],
      default: 'pending',
    },
    paymentReleasedAt: {
      type: Date,
      default: null,
    },
    attachments: [
      {
        type: String, // URL to file
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', ApplicationSchema);


