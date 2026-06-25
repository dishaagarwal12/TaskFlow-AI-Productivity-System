# TaskFlow — Complete Study Guide & Interview Preparation

---

## PART 1: PROJECT OVERVIEW

### What is TaskFlow?

TaskFlow is a full-stack SaaS (Software as a Service) productivity platform. It allows users to:
- Register and log in securely using JWT tokens
- Create, update, filter, and delete tasks
- View a productivity dashboard with live statistics
- Get an AI-generated summary of their current workload

---

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React.js + Tailwind CSS | User interface |
| Backend | Node.js + Express.js | REST API server |
| Database | MongoDB + Mongoose | Data storage |
| Auth | JWT + bcrypt | Secure authentication |
| AI | Google Gemini API | Workload analysis |

---

### Project Folder Structure

```
ShrutiProject/
├── backend/
│   ├── config/db.js              → MongoDB connection setup
│   ├── models/User.js            → User data schema
│   ├── models/Task.js            → Task data schema
│   ├── controllers/authController.js  → Register & Login logic
│   ├── controllers/taskController.js  → All task operations + AI
│   ├── middleware/authMiddleware.js    → JWT verification
│   ├── middleware/logger.js           → Request logging
│   ├── routes/authRoutes.js           → Auth API routes
│   ├── routes/taskRoutes.js           → Task API routes
│   └── server.js                      → App entry point
│
├── frontend/src/
│   ├── api/axios.js              → HTTP client with auth header
│   ├── context/AuthContext.js    → Global auth state
│   ├── components/
│   │   ├── Navbar.js             → Top navigation bar
│   │   ├── Spinner.js            → Loading indicator
│   │   ├── TaskModal.js          → Add/Edit task popup form
│   │   └── ProtectedRoute.js     → Route guard
│   └── pages/
│       ├── Login.js              → Login page
│       ├── Register.js           → Registration page
│       ├── Dashboard.js          → Stats + chart + AI summary
│       ├── TaskManager.js        → Task list with CRUD
│       └── TaskDetail.js         → Single task view
│
├── README.md
├── .env.example
└── ai_prompt.txt
```

---

## PART 2: HOW EACH PART WORKS (EXPLAINED SIMPLY)

---

### 1. MongoDB Data Models

#### User Model
```
User {
  name: String
  email: String (unique)
  password: String (hashed, never plain text)
  created_at: Date (auto)
}
```

#### Task Model
```
Task {
  title: String (required)
  description: String
  status: "Todo" | "In Progress" | "Completed" | "Overdue"
  priority: "Low" | "Medium" | "High"
  due_date: Date (required)
  assigned_to: ObjectId → references User
  project_name: String
  created_at: Date (auto)
  updated_at: Date (auto)
}
```

**Relationship:** One User → Many Tasks. The `assigned_to` field in Task holds the User's `_id`, creating a one-to-many relationship.

---

### 2. Authentication Flow (How Login Works)

```
Step 1: User fills in email + password on Login page
Step 2: Frontend sends POST /api/auth/login to backend
Step 3: Backend finds user in MongoDB by email
Step 4: bcrypt compares the typed password with the stored hash
Step 5: If match → backend generates a JWT token and sends it back
Step 6: Frontend stores the token in localStorage
Step 7: Every future API request includes this token in the header:
        Authorization: Bearer <token>
Step 8: The backend's "protect" middleware verifies the token
Step 9: If valid → request proceeds. If invalid → 401 Unauthorized
```

---

### 3. JWT (JSON Web Token) — How It Works

A JWT has 3 parts separated by dots:
```
eyJhbGciOiJIUzI1NiJ9  .  eyJpZCI6IjEyMyJ9  .  signature
     HEADER                   PAYLOAD             SIGNATURE
```
- **Header:** Algorithm used (HS256)
- **Payload:** Data stored (user id, expiry time)
- **Signature:** HMAC hash of header+payload using secret key

Nobody can fake a JWT without knowing the secret key. The backend signs it on login and verifies it on every protected request.

---

### 4. Password Hashing (bcrypt)

Passwords are NEVER stored as plain text. Here is what happens:

```
User types: "mypassword123"

bcrypt generates a salt:  "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"

bcrypt hashes: "mypassword123" + salt = "$2b$10$N9qo8...somehashedvalue"

This hash is stored in MongoDB.

On login: bcrypt.compare("mypassword123", storedHash) → true or false
```

bcrypt is one-way — you cannot reverse a hash back to the original password.

---

### 5. REST API Endpoints Summary

| Method | Endpoint | Auth Required | What it does |
|--------|----------|---------------|--------------|
| POST | /api/auth/register | No | Create new user account |
| POST | /api/auth/login | No | Login, get JWT token |
| POST | /api/tasks | Yes | Create a new task |
| GET | /api/tasks | Yes | Get all my tasks (with filters) |
| GET | /api/tasks/summary | Yes | Get stats (totals, completion rate) |
| POST | /api/tasks/ai-summary | Yes | Get AI workload analysis |
| GET | /api/tasks/:id | Yes | Get one specific task |
| PUT | /api/tasks/:id | Yes | Update a task |
| DELETE | /api/tasks/:id | Yes | Delete a task |

---

### 6. Server-Side Filtering

When the user picks "High Priority" in the Task Manager dropdown, the app does NOT download all tasks and filter them in the browser. Instead it sends:

```
GET /api/tasks?priority=High
```

The backend runs:
```javascript
const filter = { assigned_to: req.user._id };
if (priority) filter.priority = priority;
const tasks = await Task.find(filter);
```

This is better because: less data is transferred, the database uses indexed queries, and it scales well with large datasets.

---

### 7. Frontend Architecture (React)

**React Functional Components + Hooks used:**
- `useState` — manages local state (form values, loading flags, error messages)
- `useEffect` — runs API calls when the page loads or filters change
- `useContext` — reads global auth state (AuthContext)
- `useNavigate` — programmatic navigation between pages
- `useParams` — reads the task ID from the URL (e.g., /tasks/abc123)
- `useCallback` — memoizes the fetchTasks function so it doesn't recreate on every render

**How protected routes work:**
```jsx
// ProtectedRoute.js
if (!isAuthenticated) return <Navigate to="/login" />;
return children; // render the page
```
Any page wrapped in `<ProtectedRoute>` redirects to login if no token is found in localStorage.

---

### 8. AuthContext — Global State Management

Instead of passing the JWT token as a prop through every component, it is stored in a React Context that any component can read:

```javascript
// Any component can do:
const { user, token, login, logout } = useAuth();
```

When `login(data)` is called, it saves the token and user info both in `localStorage` (survives page refresh) and in React state (instant UI updates).

---

### 9. Axios Interceptor — Automatic Auth Header

```javascript
// src/api/axios.js
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

This runs before EVERY request. We never have to manually add the auth header in any page — it happens automatically.

---

### 10. AI Integration (Google Gemini)

When the user clicks "Generate AI Summary":

```
1. Frontend sends POST /api/tasks/ai-summary (with JWT)
2. Backend fetches all user's tasks from MongoDB
3. Backend builds a prompt describing the tasks
4. Backend sends the prompt to Gemini API via axios
5. Gemini returns a JSON response with 4 fields
6. Backend parses the JSON and sends it to frontend
7. Frontend displays it in 4 colored cards
```

The prompt explicitly says "Return ONLY valid JSON, no explanation, no markdown" to ensure the response is always parseable.

---

## PART 3: INTERVIEW QUESTIONS AND ANSWERS

---

### SECTION A: GENERAL FULL STACK QUESTIONS

---

**Q1. Walk me through this project. What does it do and how is it structured?**

**Answer:**
TaskFlow is a full-stack task management web application. On the frontend, users can register, log in, create and manage tasks, and view productivity statistics through a dashboard. On the backend, I built a REST API using Node.js and Express that handles authentication, task CRUD operations, and an AI integration. MongoDB stores the data, and JWT tokens handle authentication. The project is split into a `/backend` folder for the API and a `/frontend` folder for the React application.

---

**Q2. What is the difference between frontend and backend?**

**Answer:**
The frontend is what the user sees and interacts with — in this project it is the React application running in the browser. The backend is the server that the frontend talks to — it handles business logic, communicates with the database, and returns data. The frontend cannot directly access the database; it must go through the backend API. This separation improves security because the database credentials never reach the browser.

---

**Q3. What is a REST API?**

**Answer:**
REST stands for Representational State Transfer. It is a standard way to design web APIs. A REST API uses HTTP methods to perform operations:
- GET — read data
- POST — create data
- PUT/PATCH — update data
- DELETE — remove data

Each operation targets a URL (called an endpoint) like `/api/tasks`. The server responds with JSON data and an HTTP status code (200 for success, 404 for not found, 401 for unauthorized, etc.).

---

**Q4. Why did you choose MongoDB over MySQL for this project?**

**Answer:**
I chose MongoDB because it is a document database that stores data as JSON-like objects, which fits naturally with JavaScript and Node.js. For a task management app where task fields might evolve over time (adding tags, attachments, comments), MongoDB allows schema changes without complex migrations. It also pairs seamlessly with Mongoose, which provides model validation and a clean query interface. MySQL would have been a valid choice too, but MongoDB's flexibility and ease of setup made it a better fit here.

---

**Q5. What is the MVC pattern? Does your project follow it?**

**Answer:**
MVC stands for Model-View-Controller. It is a design pattern that separates an application into three layers:
- **Model** — the data layer (in this project: User.js and Task.js Mongoose schemas)
- **View** — the presentation layer (the React frontend)
- **Controller** — the business logic layer (authController.js and taskController.js)

Yes, this project loosely follows MVC. The backend separates concerns into models, controllers, and routes, and the frontend is the view layer.

---

### SECTION B: NODE.JS AND EXPRESS QUESTIONS

---

**Q6. What is Node.js and why use it for a backend?**

**Answer:**
Node.js is a JavaScript runtime that runs JavaScript code outside the browser, on the server. It uses a non-blocking, event-driven architecture, which means it can handle many simultaneous requests without waiting for one to finish before starting another. For this project, using Node.js meant the entire application — frontend and backend — is written in JavaScript, which reduces context switching and allows sharing of concepts like async/await across both layers.

---

**Q7. What is Express.js?**

**Answer:**
Express is a lightweight web framework built on top of Node.js. It makes it easy to define API routes, apply middleware, handle HTTP requests and responses, and structure the application. Without Express, you would need to write a lot of low-level Node.js HTTP code manually. In this project, Express handles all routing (`app.use('/api/tasks', taskRoutes)`) and middleware like CORS and JSON parsing.

---

**Q8. What is middleware in Express?**

**Answer:**
Middleware is a function that sits between the incoming request and the final route handler. It has access to the request object, the response object, and a `next()` function. In this project I used three types:
- **Built-in middleware:** `express.json()` parses incoming JSON request bodies
- **Third-party middleware:** `cors()` allows cross-origin requests from the React app
- **Custom middleware:** `protect` (JWT verification) and `logger` (request logging)

Middleware runs in order — if `protect` rejects a request with 401, the route handler never executes.

---

**Q9. What is CORS and why is it needed?**

**Answer:**
CORS stands for Cross-Origin Resource Sharing. Browsers block JavaScript from making requests to a different domain/port than the page it is running on — this is called the Same-Origin Policy. Since the React frontend runs on `localhost:3000` and the backend runs on `localhost:5000`, they are different origins. The `cors()` middleware on the backend adds HTTP headers that tell the browser it is safe to allow these cross-origin requests.

---

**Q10. How does your request logger middleware work?**

**Answer:**
```javascript
const logger = (req, res, next) => {
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode}`);
  });
  next();
};
```
It listens for the `finish` event on the response object, which fires after the response has been sent. This way it can log the final status code (200, 404, 401, etc.) along with the method and path. Calling `next()` ensures the request continues to the actual route handler.

---

**Q11. What does `async/await` do and why is it used here?**

**Answer:**
`async/await` is JavaScript's way of handling asynchronous operations (like database queries or API calls) in a readable, synchronous-looking style. Without it, you would use callback functions or promise chains (`.then().catch()`), which become hard to read. In this project, every database operation (like `Task.find()` or `User.create()`) is asynchronous — they talk to MongoDB over a network. Using `await` pauses execution until the database responds, then continues with the result. The `async` keyword on the function tells JavaScript it will contain `await` expressions.

---

### SECTION C: MONGODB AND MONGOOSE QUESTIONS

---

**Q12. What is Mongoose and what does it do?**

**Answer:**
Mongoose is an Object Document Mapper (ODM) for MongoDB in Node.js. It provides:
- **Schemas** — define the shape and validation rules for documents
- **Models** — provide methods to query and manipulate the database (`find`, `create`, `findById`, etc.)
- **Validation** — automatically validates data before saving (e.g., `required: true`, `enum`)
- **Middleware** — hooks that run before/after save, delete, etc.

Without Mongoose, you would use the raw MongoDB Node.js driver, which has no schema validation or model structure.

---

**Q13. What is the difference between SQL and NoSQL databases?**

**Answer:**

| SQL (e.g., MySQL) | NoSQL (e.g., MongoDB) |
|-------------------|----------------------|
| Tables with rows and columns | Collections with documents (JSON-like) |
| Fixed schema — all rows have same columns | Flexible schema — each document can differ |
| Strong relationships via JOIN | References or embedding |
| ACID transactions built-in | Eventual consistency (though MongoDB now supports transactions) |
| Best for structured, relational data | Best for flexible, hierarchical, or rapidly changing data |

For TaskFlow, MongoDB was chosen because the task schema may need to evolve, and the document model maps naturally to the JSON we send and receive via the API.

---

**Q14. How does the relationship between User and Task work in MongoDB?**

**Answer:**
MongoDB does not have foreign keys like SQL. Instead, the Task document stores the User's `_id` in a field called `assigned_to`:

```javascript
assigned_to: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
  required: true
}
```

This is called a **reference** (or manual reference). When querying tasks, we filter by `assigned_to: req.user._id` to only return tasks belonging to the logged-in user. The `ref: 'User'` allows Mongoose's `populate()` method to automatically fill in the full user object if needed.

---

**Q15. What is Mongoose's `.find()` and how did you use it for filtering?**

**Answer:**
`Task.find(filter)` queries the MongoDB collection and returns all documents matching the filter object. In this project:

```javascript
const filter = { assigned_to: req.user._id };
if (status) filter.status = status;
if (priority) filter.priority = priority;
if (project) filter.project_name = project;

const tasks = await Task.find(filter).sort({ created_at: -1 });
```

The filter object is built dynamically based on which query parameters the user sent. Only conditions that exist are added to the filter, so if no filters are set, all tasks for that user are returned.

---

### SECTION D: AUTHENTICATION QUESTIONS

---

**Q16. What is JWT (JSON Web Token) and how does it work?**

**Answer:**
JWT is an open standard for securely transmitting information between parties as a compact, self-contained token. It has three Base64-encoded parts separated by dots:
- **Header** — contains the algorithm (e.g., HS256)
- **Payload** — contains claims (user id, expiry time)
- **Signature** — HMAC hash of header + payload using the secret key

When a user logs in, the server creates a JWT signed with a secret key and sends it to the client. On subsequent requests, the client sends this token in the `Authorization` header. The server verifies the signature — if it matches, the token is valid and the user is who they claim to be. No database lookup is needed to verify the token, making it stateless and fast.

---

**Q17. What is the difference between authentication and authorization?**

**Answer:**
- **Authentication** — verifying WHO you are (logging in with email and password, proving your identity)
- **Authorization** — verifying WHAT you can access (checking if the authenticated user has permission to do a specific thing)

In this project:
- Authentication happens at `/api/auth/login` — the user proves their identity with credentials
- Authorization happens in the `protect` middleware and in task controllers — even after logging in, users can only access their OWN tasks, not anyone else's

---

**Q18. Why do you always return the same error message for wrong email and wrong password?**

**Answer:**
This is a security best practice to prevent **user enumeration attacks**. If the API returned "email not found" for one case and "wrong password" for another, an attacker could use this information to confirm which email addresses are registered in the system. By always returning "Invalid credentials", we give no information about whether the email exists or not, making it much harder for attackers to enumerate valid accounts.

---

**Q19. What is bcrypt and why is it used instead of MD5 or SHA256?**

**Answer:**
bcrypt is a password hashing function specifically designed for storing passwords securely. MD5 and SHA256 are fast hashing algorithms — they can hash billions of passwords per second on modern hardware, making brute-force attacks feasible. bcrypt is intentionally slow and includes a cost factor (salt rounds) that can be increased over time as hardware gets faster. It also automatically generates a unique random salt for each password, so two users with the same password will have completely different hashes. This defeats rainbow table attacks.

---

**Q20. Where do you store the JWT token on the frontend and why?**

**Answer:**
The JWT is stored in `localStorage`. On every API request, the axios interceptor reads it from localStorage and adds it to the Authorization header automatically. The alternative is storing it in an `httpOnly` cookie, which is more secure against XSS attacks (JavaScript cannot read httpOnly cookies). However, for this assignment, localStorage was used for simplicity and to keep the implementation straightforward. In a production application, httpOnly cookies would be the preferred approach.

---

### SECTION E: REACT.JS QUESTIONS

---

**Q21. What is the difference between class components and functional components in React?**

**Answer:**
Class components are the older way of writing React — they use ES6 classes and lifecycle methods like `componentDidMount`, `componentDidUpdate`, etc. Functional components are plain JavaScript functions. Since React 16.8 introduced Hooks, functional components can do everything class components can — manage state with `useState`, handle side effects with `useEffect`, and share logic with custom hooks. This project uses exclusively functional components because they are simpler, have less boilerplate, and are the modern React standard.

---

**Q22. Explain the React hooks used in this project.**

**Answer:**
- **`useState`** — declares a state variable. When you call `setState(newValue)`, React re-renders the component with the new value. Used for form inputs, loading flags, error messages, task lists.
- **`useEffect`** — runs side effects after render. Used to fetch tasks from the API when the page loads or when filters change. The dependency array controls when it re-runs.
- **`useContext`** — reads a value from a React Context. Used to access `user`, `token`, `login`, and `logout` from AuthContext without prop drilling.
- **`useNavigate`** — from React Router. Allows programmatic navigation (e.g., redirect to dashboard after login).
- **`useParams`** — from React Router. Reads URL parameters like the task ID from `/tasks/:id`.
- **`useCallback`** — memoizes a function so it does not get recreated on every render. Used for `fetchTasks` so it can be safely used as a `useEffect` dependency.

---

**Q23. What is the React Context API and why did you use it?**

**Answer:**
The Context API is React's built-in solution for sharing state across many components without passing it as props through every level (called prop drilling). In this project, the authenticated user's token and name are needed in Navbar (to show the user's name), ProtectedRoute (to check if logged in), Login (to redirect if already logged in), and every page that makes API calls. Passing these as props from App.js down to every component would be messy. AuthContext wraps the whole app and any component can access auth state with a single `useAuth()` hook call.

---

**Q24. What is the purpose of the axios interceptor in your project?**

**Answer:**
The interceptor intercepts every outgoing HTTP request before it is sent. In this project it automatically adds the JWT token to the `Authorization` header:

```javascript
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

Without this, every single API call in every page and component would need to manually include `headers: { Authorization: Bearer ${token} }`. The interceptor centralises this logic in one place and keeps all pages clean.

---

**Q25. How do protected routes work in your React app?**

**Answer:**
The `ProtectedRoute` component wraps any route that requires authentication:

```jsx
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};
```

If the user has a valid JWT token in localStorage, `isAuthenticated` is true and the page renders. If not, they are immediately redirected to the login page. In App.js, every page except Login and Register is wrapped in `<ProtectedRoute>`. The `replace` prop replaces the current history entry so the back button does not return to the protected page.

---

**Q26. What is Tailwind CSS and how is it different from regular CSS?**

**Answer:**
Tailwind CSS is a utility-first CSS framework. Instead of writing custom CSS classes, you apply pre-built utility classes directly in your HTML/JSX. For example, `className="text-sm font-bold text-blue-600 px-4 py-2 rounded-lg"` applies font size, font weight, color, padding, and border radius all at once. Compared to regular CSS or frameworks like Bootstrap:
- No custom CSS files to maintain
- No naming conflicts
- Highly consistent spacing/color system
- Smaller bundle size in production (unused styles are purged)
- Fast to prototype and iterate on UI

---

### SECTION F: AI INTEGRATION QUESTIONS

---

**Q27. Which AI service did you use and why?**

**Answer:**
I used Google Gemini (specifically the `gemini-1.5-flash` model) because it has a free tier available through Google AI Studio that does not require a credit card. The API is accessed via a simple HTTP POST request, and the model is capable enough to return structured JSON responses reliably. The free quota is more than sufficient for this assignment. It is also a modern, well-documented API with strong performance on structured output tasks.

---

**Q28. How did you ensure the AI always returns valid JSON?**

**Answer:**
Three techniques were used:
1. **Explicit instruction in the prompt:** "Return ONLY a valid JSON object with exactly these four keys and no other text, explanation, or markdown"
2. **Low temperature setting (0.3):** Lower temperature makes the model less creative and more deterministic, reducing the chance it adds extra text
3. **Error handling:** The backend wraps `JSON.parse()` in a try-catch. If parsing fails, it logs the raw response and returns a 500 error with the message "AI response could not be parsed" instead of crashing

```javascript
try {
  parsed = JSON.parse(cleaned);
} catch (parseError) {
  console.error('AI raw response could not be parsed:', rawText);
  return res.status(500).json({ message: 'AI response could not be parsed' });
}
```

---

**Q29. Why is the AI called from the backend and not directly from the frontend?**

**Answer:**
The Gemini API key is a secret credential that must never be exposed in the browser. If the AI call were made from the frontend, the API key would be visible in the browser's network tab or in the JavaScript source code, allowing anyone to steal and misuse it. By routing the AI call through the backend, the API key stays in the `.env` file on the server and is never sent to the client.

---

### SECTION G: SECURITY QUESTIONS

---

**Q30. What security measures did you implement in this project?**

**Answer:**
Several security measures were implemented:
1. **Password hashing with bcrypt** — passwords are never stored in plain text
2. **JWT authentication** — every protected route requires a valid signed token
3. **User data isolation** — all task queries filter by `assigned_to: req.user._id`, so users can only access their own data
4. **Generic error messages for login** — prevents user enumeration
5. **Environment variables** — secrets (JWT key, API key, DB URI) are never hardcoded
6. **`.gitignore`** — the `.env` file is excluded from version control
7. **JWT expiry** — tokens expire after 7 days, limiting the window if a token is compromised

---

**Q31. What is SQL injection and how is it prevented in this project?**

**Answer:**
SQL injection is an attack where malicious SQL code is inserted into a query through user input, potentially giving the attacker access to the entire database. This project uses MongoDB (not SQL), and Mongoose automatically sanitises query parameters by treating them as JavaScript objects rather than raw query strings. Additionally, since we validate and control the exact fields we pass to MongoDB queries, there is no risk of NoSQL injection in the current implementation.

---

**Q32. What would you improve from a security perspective in a production version?**

**Answer:**
- Store JWT in httpOnly cookies instead of localStorage (prevents XSS attacks from stealing tokens)
- Add rate limiting on auth endpoints to prevent brute-force attacks
- Add input validation middleware (e.g., express-validator) on all endpoints
- Use HTTPS in production to encrypt data in transit
- Add refresh token mechanism so short-lived access tokens can be renewed without re-login
- Implement CSRF protection for cookie-based auth

---

### SECTION H: SYSTEM DESIGN QUESTIONS

---

**Q33. How would you scale this application if it needed to handle 1 million users?**

**Answer:**
Several changes would be needed:
- **Database:** Add MongoDB indexes on frequently queried fields (`assigned_to`, `status`, `priority`). Use MongoDB Atlas auto-scaling or replica sets
- **Backend:** Deploy multiple instances of the Node.js server behind a load balancer (e.g., Nginx or AWS ALB)
- **Caching:** Use Redis to cache summary statistics so they are not recalculated on every request
- **Frontend:** Host the React build on a CDN (CloudFront, Vercel) for fast global delivery
- **Auth:** Keep JWT stateless so any backend instance can verify tokens without shared session storage
- **AI:** Queue AI summary requests and process them asynchronously rather than making the user wait

---

**Q34. What is the difference between synchronous and asynchronous code? Give an example from your project.**

**Answer:**
Synchronous code runs line by line — each line waits for the previous to finish. Asynchronous code can start an operation (like a network request) and continue to the next line without waiting, then handle the result when it arrives.

In this project, every database call is asynchronous:
```javascript
// Synchronous - would BLOCK the server for every user while waiting:
const tasks = Task.find({ assigned_to: userId }); // BAD

// Asynchronous - server can handle other requests while waiting:
const tasks = await Task.find({ assigned_to: userId }); // GOOD
```

Node.js is single-threaded. If one database query blocked execution, no other users could be served. Using `async/await` (built on Promises) allows Node.js to handle thousands of concurrent requests efficiently.

---

**Q35. What HTTP status codes did you use and what do they mean?**

**Answer:**
| Code | Meaning | Used when |
|------|---------|-----------|
| 200 | OK | Successful GET, PUT, DELETE |
| 201 | Created | Successful POST (new resource created) |
| 400 | Bad Request | Missing required fields, duplicate email |
| 401 | Unauthorized | No token, invalid token, wrong credentials |
| 404 | Not Found | Task ID does not exist or belongs to another user |
| 500 | Internal Server Error | AI parsing failed, unexpected server errors |

---

### SECTION I: COMMON BEHAVIOURAL QUESTIONS

---

**Q36. What challenges did you face in this project?**

**Answer:**
The main challenge was ensuring the AI endpoint always returned parseable JSON. Large language models can sometimes add extra text, explanation, or markdown code fences around their JSON output. I solved this by:
- Writing a very explicit prompt that says "Return ONLY valid JSON and nothing else"
- Adding a `.replace(/\`\`\`json|\`\`\`/g, '').trim()` cleanup step to strip any accidental markdown fences
- Wrapping the parse in try-catch with a graceful 500 error response

Another challenge was ensuring the `/tasks/summary` and `/tasks/ai-summary` routes were declared BEFORE the `/:id` route in Express, because Express matches routes in order and `/summary` would otherwise be matched as `/:id` with id = "summary".

---

**Q37. What trade-offs did you make?**

**Answer:**
- **JWT in localStorage vs httpOnly cookies:** localStorage is less secure (vulnerable to XSS) but simpler to implement. A production app would use httpOnly cookies.
- **Server-side filtering vs client-side filtering:** I chose server-side filtering as required, which means a new API call on each filter change. The trade-off is slightly more network requests, but better performance at scale and correct data isolation.
- **No pagination:** The task list loads all tasks at once. For large datasets, pagination would be needed, but for this scope it keeps the code simpler.
- **Google Gemini over OpenAI:** Chosen because it is free without a credit card, though OpenAI's GPT models might produce more consistent structured output.

---

**Q38. What would you add given more time?**

**Answer:**
- Real-time updates using WebSockets (Socket.io) so task changes appear instantly for all team members
- Email notifications for overdue tasks using Nodemailer
- File attachments on tasks using AWS S3 or Cloudinary
- Team/workspace feature so multiple users can collaborate on shared projects
- Mobile responsive design and a React Native mobile app
- Unit and integration tests using Jest and React Testing Library
- Pagination and infinite scroll on the task list
- Dark mode using Tailwind's dark class
- Drag-and-drop Kanban board view as an alternative to the table view

---

## PART 4: QUICK REFERENCE — KEY CONCEPTS

---

### Things to remember about this project

| Topic | Key Point |
|-------|-----------|
| Why MongoDB | Flexible schema, JSON-native, easy with Mongoose, no migrations needed |
| Why JWT | Stateless authentication, no server-side session storage needed |
| Why bcrypt | Slow by design, salted, prevents rainbow table and brute-force attacks |
| Why filters server-side | Performance, security, data isolation |
| Why AI from backend | API key must never reach the browser |
| What protect middleware does | Reads Bearer token, verifies it, attaches user to req |
| What AuthContext does | Shares JWT state globally without prop drilling |
| What axios interceptor does | Auto-adds Authorization header to every request |
| Why /summary before /:id | Express route order matters; specific routes must come before param routes |
| What CORS does | Allows frontend (port 3000) to call backend (port 5000) |

---

### Common Mistakes to Avoid in Interviews

1. Do NOT say "I used React for the backend" — React is ONLY frontend
2. Do NOT say passwords are encrypted — they are HASHED (hashing is one-way, encryption is two-way)
3. Do NOT say JWT is stored in the database — it is stateless, stored client-side
4. Do NOT confuse authentication (who are you) with authorization (what can you do)
5. Do NOT say MongoDB has no relationships — it supports references via ObjectId

---

*End of Study Guide — Good luck with your interview!*
