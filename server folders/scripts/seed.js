/* eslint-disable no-console */
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

require('dotenv').config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const Freelancer = require('../models/Freelancer');
const Project = require('../models/Project');
const Application = require('../models/Application');
const Payment = require('../models/Payment');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/Freelancing';

const PASSWORD = 'password123';

async function connect() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');
}

async function clearCollections() {
  await Promise.all([
    User.deleteMany({}),
    Freelancer.deleteMany({}),
    Project.deleteMany({}),
    Application.deleteMany({}),
    Payment.deleteMany({}),
  ]);
  console.log('🧹 Cleared existing data');
}

async function seed() {
  await connect();
  await clearCollections();

  const hashedPassword = await bcrypt.hash(PASSWORD, 10);

  const admin = await User.create({
    name: 'Avery Admin',
    email: 'admin@sbworks.dev',
    password: hashedPassword,
    accountType: 'admin',
  });

  const client = await User.create({
    name: 'Clara Client',
    email: 'client@sbworks.dev',
    password: hashedPassword,
    accountType: 'client',
  });

  const freelancerUser = await User.create({
    name: 'Sarah Freelancer',
    email: 'sarah@sbworks.dev',
    password: hashedPassword,
    accountType: 'freelancer',
  });

  const freelancerProfile = await Freelancer.create({
    user: freelancerUser._id,
    title: 'Brand & UI Specialist',
    skills: ['Brand Strategy', 'Illustrator', 'Figma', 'Photoshop'],
    experienceYears: 3,
    hourlyRate: 45,
    bio: 'Designer focused on modern brands and delightful UI.',
    rating: 4.8,
    completedProjects: 12,
  });

  const openProject = await Project.create({
    client: client._id,
    title: 'Sugar Rush Packaging Refresh',
    description:
      'Reimagine the Sugar Rush line with vibrant packaging that captures a modern artisan feel.',
    budgetMin: 600,
    budgetMax: 1200,
    skillsRequired: ['Branding', 'Illustrator', 'Packaging'],
    status: 'open',
  });

  const inProgressProject = await Project.create({
    client: client._id,
    title: 'Bakery Website Revamp',
    description:
      'Design and build a responsive marketing site for the bakery with online ordering.',
    budgetMin: 900,
    budgetMax: 1800,
    skillsRequired: ['React', 'Node.js', 'UI/UX'],
    status: 'in_progress',
  });

  await Application.create({
    project: openProject._id,
    freelancer: freelancerProfile._id,
    coverLetter:
      'I have shipped multiple confectionery rebrands and can deliver concepts within a week.',
    proposedRate: 950,
    portfolioLink: 'https://behance.net/sarah-folio',
  });

  const acceptedApplication = await Application.create({
    project: inProgressProject._id,
    freelancer: freelancerProfile._id,
    coverLetter:
      'Full MERN stack experience with focus on high-converting marketing sites.',
    proposedRate: 1450,
    portfolioLink: 'https://dribbble.com/sarahui',
    status: 'accepted',
    deliveryLink: 'https://drive.google.com/s/accepted-mockups',
    submittedAt: new Date(),
    paymentStatus: 'released',
    paymentReleasedAt: new Date(),
    clientFeedback: 'Amazing collaboration and timely delivery!',
    clientRating: 5,
  });

  inProgressProject.acceptedApplication = acceptedApplication._id;
  await inProgressProject.save();

  await Payment.create({
    application: acceptedApplication._id,
    project: inProgressProject._id,
    client: client._id,
    freelancer: freelancerUser._id,
    amount: acceptedApplication.proposedRate,
    method: 'manual',
    status: 'released',
    reference: `SEED-${Date.now()}`,
    settledAt: new Date(),
  });

  console.log('🌱 Seed data created successfully.');
  console.log('Login credentials (all use password: password123):');
  console.log('- Admin    → admin@sbworks.dev');
  console.log('- Client   → client@sbworks.dev');
  console.log('- Freelancer → sarah@sbworks.dev');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  mongoose.disconnect().finally(() => process.exit(1));
});


