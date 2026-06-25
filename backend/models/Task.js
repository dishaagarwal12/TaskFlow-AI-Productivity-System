/*
 * Task model for TaskFlow.
 *
 * Relationship: Each Task belongs to exactly one User via assigned_to (ObjectId ref
 * to the User collection). All task queries are scoped to the authenticated user's id,
 * so users can never read or modify each other's tasks.
 *
 * Why MongoDB: Schema flexibility lets us add new task fields (tags, attachments,
 * comments) in the future without migrations. The document model keeps all task data
 * in one collection, making reads fast and queries straightforward.
 */

const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Todo', 'In Progress', 'Completed', 'Overdue'],
      default: 'Todo',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    due_date: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    assigned_to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    project_name: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

module.exports = mongoose.model('Task', taskSchema);
