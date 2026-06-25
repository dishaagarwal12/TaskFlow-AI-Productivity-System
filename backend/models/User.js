/*
 * User model for TaskFlow.
 *
 * Relationship: One User can have many Tasks. The Task model references
 * User via the assigned_to field (ObjectId ref). When a user is fetched,
 * their tasks are retrieved separately by filtering on assigned_to.
 *
 * Why MongoDB: MongoDB's flexible document model suits this application well
 * because task fields may grow over time and the schema can evolve without
 * costly migrations. It also pairs naturally with Mongoose for rapid development.
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

module.exports = mongoose.model('User', userSchema);
