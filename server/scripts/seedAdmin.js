import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { ROLES, USER_STATUS } from '../utils/constants.js';

/**
 * Creates the independent initial Admin account (User only — NO Faculty profile).
 * Safe & idempotent: exits cleanly if an admin already exists.
 */
const seedAdmin = async () => {
  const uri = process.env.MONGO_URI;
  const email = (process.env.ADMIN_EMAIL || 'admin@smartcampus.edu')
    .toLowerCase()
    .trim();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.ADMIN_NAME || 'System Administrator';

  if (!uri) {
    console.error('ERROR: MONGO_URI is not set in environment variables.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin account already exists for ${email}. Skipping.`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await User.hashPassword(password);
  await User.create({
    name,
    email,
    passwordHash,
    role: ROLES.ADMIN,
    status: USER_STATUS.ACTIVE,
  });

  console.log(`Created independent Admin user: ${email}`);
  await mongoose.disconnect();
};

seedAdmin().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
