# TaskFlow — Full Stack Task Management & Productivity System

TaskFlow is a SaaS productivity platform that lets teams create and manage tasks, track progress in real time, and receive AI-generated workload summaries. It is built with a React.js frontend, a Node.js + Express backend, MongoDB for persistence, and Google Gemini for AI-powered insights.

---

## Folder Structure

```
ShrutiProject/
├── backend/
│   ├── config/         # Database connection
│   ├── controllers/    # Route handler logic
│   ├── middleware/     # JWT auth guard, request logger
│   ├── models/         # Mongoose schemas (User, Task)
│   ├── routes/         # Express routers
│   ├── server.js       # App entry point
│   └── .env.example
├── frontend/
│   └── src/
│       ├── api/        # Axios instance with auth interceptor
│       ├── components/ # Navbar, Spinner, TaskModal, ProtectedRoute
│       ├── context/    # AuthContext (JWT state management)
│       └── pages/      # Login, Register, Dashboard, TaskManager, TaskDetail
├── README.md
├── .env.example
└── ai_prompt.txt
```

---

## Prerequisites

- Node.js v18+
- A MongoDB Atlas cluster (free tier works)
- A Google Gemini API key (free — get it at https://aistudio.google.com/app/apikey)

---

## Running the Backend

```bash
cd backend
cp .env.example .env
# Fill in your MONGO_URI, JWT_SECRET, and GEMINI_API_KEY in .env
npm install
npm run dev        # development (nodemon)
# or
npm start          # production
```

The server starts on port 5000 by default. You should see:

```
MongoDB connected: <your-host>
Server running on port 5000
```

---

## Running the Frontend

```bash
cd frontend
npm install
npm start
```

The React app starts on http://localhost:3000 and connects to the backend at http://localhost:5000.

---

## Environment Variables

| Variable        | Description                                      |
|-----------------|--------------------------------------------------|
| `PORT`          | Port the Express server listens on (default 5000)|
| `MONGO_URI`     | MongoDB connection string                        |
| `JWT_SECRET`    | Secret key used to sign and verify JWT tokens    |
| `GEMINI_API_KEY`| Google Gemini API key for AI workload summaries  |

> **Never commit your `.env` file.** Only `.env.example` belongs in the repository.

---

## API Endpoints

### Authentication

#### POST /api/auth/register
Register a new user.

**Request body:**
```json
{ "name": "Shruti Sharma", "email": "shruti@example.com", "password": "secret123" }
```
**Response (201):**
```json
{ "token": "<jwt>", "name": "Shruti Sharma", "email": "shruti@example.com" }
```

---

#### POST /api/auth/login
Log in with existing credentials.

**Request body:**
```json
{ "email": "shruti@example.com", "password": "secret123" }
```
**Response (200):**
```json
{ "token": "<jwt>", "name": "Shruti Sharma", "email": "shruti@example.com" }
```

---

### Tasks  
All task endpoints require `Authorization: Bearer <token>` header.

#### POST /api/tasks
Create a new task.

**Request body:**
```json
{
  "title": "Design landing page",
  "description": "Create wireframes and mockups",
  "status": "Todo",
  "priority": "High",
  "due_date": "2025-07-10",
  "project_name": "Website Redesign"
}
```
**Response (201):** Full task object

---

#### GET /api/tasks
Get all tasks for the authenticated user. Supports optional query parameters:
- `?status=In Progress`
- `?priority=High`
- `?project=Website Redesign`

**Response (200):** Array of task objects

---

#### GET /api/tasks/:id
Get a single task by ID.

**Response (200):** Task object | **404** if not found or not owned by user

---

#### PUT /api/tasks/:id
Update a task. Any combination of fields can be passed.

**Request body:**
```json
{ "status": "Completed" }
```
**Response (200):** Updated task object

---

#### DELETE /api/tasks/:id
Delete a task.

**Response (200):**
```json
{ "message": "Task deleted successfully" }
```

---

#### GET /api/tasks/summary
Get aggregate statistics for the authenticated user's tasks.

**Response (200):**
```json
{
  "total_tasks": 10,
  "total_completed": 3,
  "total_in_progress": 4,
  "total_todo": 2,
  "total_overdue": 1,
  "completion_rate_percent": 30.0,
  "tasks_due_today": 2
}
```

---

#### POST /api/tasks/ai-summary
Generate an AI workload summary using Google Gemini.

**Response (200):**
```json
{
  "overall_status": "Your workload is manageable but has 1 overdue task requiring attention.",
  "urgent_tasks": ["Fix login bug", "Submit quarterly report"],
  "productivity_tip": "Group your In Progress tasks by project to reduce context-switching.",
  "risk_flag": "1 overdue High-priority task needs immediate resolution."
}
```

---

## AI Service — Google Gemini

I chose Google Gemini (gemini-1.5-flash) because it has a free tier available through Google AI Studio that does not require a credit card. The API is straightforward to call via HTTP POST, the response quality is strong for structured JSON generation, and the free quota is more than sufficient for this assignment. The model is called programmatically from the backend using axios, so the user experience feels seamless within the app.

---

## End-to-End Verification Checklist

- [x] Server starts and connects to MongoDB successfully
- [x] Register and Login return JWT tokens correctly
- [x] All task endpoints return correct responses when tested in Postman
- [x] Query parameter filters on GET /api/tasks work correctly (server-side)
- [x] GET /api/tasks/summary returns correct computed statistics
- [x] POST /api/tasks/ai-summary returns a valid parsed JSON response
- [x] All four frontend pages load without errors
- [x] Filters on the Task Manager page call the API with query parameters
- [x] Adding, editing, and deleting tasks updates the UI correctly
- [x] Protected routes redirect to Login when no token is present
