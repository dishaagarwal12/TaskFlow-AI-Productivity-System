const axios = require('axios');
const Task = require('../models/Task');

const createTask = async (req, res) => {
  const { title, description, status, priority, due_date, project_name } = req.body;

  if (!title || !due_date) {
    return res.status(400).json({ message: 'Title and due date are required' });
  }

  const task = await Task.create({
    title,
    description,
    status: status || 'Todo',
    priority: priority || 'Medium',
    due_date,
    project_name,
    assigned_to: req.user._id,
  });

  res.status(201).json(task);
};

const getTasks = async (req, res) => {
  const { status, priority, project } = req.query;
  const filter = { assigned_to: req.user._id };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (project) filter.project_name = project;

  const tasks = await Task.find(filter).sort({ created_at: -1 });
  res.json(tasks);
};

const getTaskById = async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, assigned_to: req.user._id });
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }
  res.json(task);
};

const updateTask = async (req, res) => {
  const { title, description, status, priority, due_date, project_name } = req.body;

  const task = await Task.findOne({ _id: req.params.id, assigned_to: req.user._id });
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (due_date !== undefined) task.due_date = due_date;
  if (project_name !== undefined) task.project_name = project_name;

  const updated = await task.save();
  res.json(updated);
};

const deleteTask = async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, assigned_to: req.user._id });
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  await task.deleteOne();
  res.json({ message: 'Task deleted successfully' });
};

const getTaskSummary = async (req, res) => {
  const tasks = await Task.find({ assigned_to: req.user._id });

  const total_tasks = tasks.length;
  const total_completed = tasks.filter((t) => t.status === 'Completed').length;
  const total_in_progress = tasks.filter((t) => t.status === 'In Progress').length;
  const total_todo = tasks.filter((t) => t.status === 'Todo').length;
  const total_overdue = tasks.filter((t) => t.status === 'Overdue').length;

  const completion_rate_percent =
    total_tasks === 0 ? 0 : parseFloat(((total_completed / total_tasks) * 100).toFixed(1));

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const tasks_due_today = tasks.filter((t) => {
    const dueStr = new Date(t.due_date).toISOString().split('T')[0];
    return dueStr === todayStr;
  }).length;

  res.json({
    total_tasks,
    total_completed,
    total_in_progress,
    total_todo,
    total_overdue,
    completion_rate_percent,
    tasks_due_today,
  });
};

const getAiSummary = async (req, res) => {
  const tasks = await Task.find({ assigned_to: req.user._id });

  const taskList = tasks.map((t) => ({
    title: t.title,
    status: t.status,
    priority: t.priority,
    due_date: new Date(t.due_date).toISOString().split('T')[0],
    project_name: t.project_name || 'General',
  }));

  const prompt = `You are a productivity assistant. Analyze the following task list and return a JSON object.

Task List:
${JSON.stringify(taskList, null, 2)}

Return ONLY a valid JSON object with exactly these four keys and no other text, explanation, or markdown:
{
  "overall_status": "One sentence describing the user's current workload health",
  "urgent_tasks": ["array", "of", "task titles", "to focus on immediately"],
  "productivity_tip": "One concrete, actionable suggestion based on the current task distribution",
  "risk_flag": "One sentence flagging overdue or high priority tasks needing attention, or exactly the string: No critical risks identified"
}`;

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3 },
      }
    );

    const rawText = response.data.candidates[0].content.parts[0].text;
    const cleaned = rawText.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (parseError) {
      console.error('AI raw response could not be parsed:', rawText);
      return res.status(500).json({ message: 'AI response could not be parsed' });
    }

    res.json(parsed);
  } catch (error) {
    console.error('AI API call failed:', error.message);
    res.status(500).json({ message: 'Failed to get AI summary. Please try again.' });
  }
};

module.exports = { createTask, getTasks, getTaskById, updateTask, deleteTask, getTaskSummary, getAiSummary };
