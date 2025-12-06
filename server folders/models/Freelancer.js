const mongoose = require('mongoose');

const FreelancerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    title: {
      type: String,
      trim: true,
    },
    skills: [
      {
        type: String,
        trim: true,
      },
    ],
    experienceYears: {
      type: Number,
      default: 0,
    },
    hourlyRate: {
      type: Number,
    },
    bio: {
      type: String,
      trim: true,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    completedProjects: {
      type: Number,
      default: 0,
    },
    upiId: {
      type: String,
      trim: true,
      default: '',
    },
    qrCode: {
      type: String, // URL to the uploaded QR code image
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Freelancer', FreelancerSchema);


