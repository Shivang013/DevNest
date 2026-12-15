# DevNest 
### Your Personal Study & Productivity Workspace

DevNest is a full-stack study and productivity platform designed to help students organize their learning, track coding progress, manage study goals, and build consistent study habits — all in one place.

It brings together structured DSA practice, personalized progress tracking, and productivity tools to create a centralized workspace for focused learning.

---

## ✨ Features

### 📊 Personalized Dashboard
- Centralized overview of learning activities and progress.
- Track study goals and monitor productivity.
- Quick access to important platform features.

### 💻 DSA Progress Tracker
- Organized collection of Data Structures and Algorithms problems.
- Browse problems by topic and difficulty.
- Track solved problems and monitor learning progress.
- Direct links to coding problems for practice.

### ⏱️ Study & Productivity
- Dedicated study sessions for focused learning.
- Set targets and monitor study consistency.
- Track personal learning activities.

### 🔐 Authentication & User Management
- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Protected application routes.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| UI & Visualization | Tailwind CSS, Lucide React, Recharts |
| Development Tools | Git, GitHub, VS Code |

---

## 🏗️ Project Architecture

DevNest follows a modular full-stack architecture with separate frontend and backend applications.

```text
DevNest/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   ├── data/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── test/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── scripts/
│   └── dev.js
│
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Getting Started

Follow these instructions to run DevNest locally.

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) (LTS recommended)
- npm
- MongoDB database (local instance or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd DevNest
```

### 2. Install Dependencies

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

Return to the project root:

```bash
cd ..
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` directory using the provided `.env.example` as a reference.

```bash
cd backend
```

Configure the required variables according to your environment.

Return to the root directory before starting the application.

For frontend configuration, create `frontend/.env` if required by your local setup.

**Important:** Never commit actual environment files, API keys, database credentials, or authentication secrets.

### 4. Run the Application

From the project root:

```bash
npm run dev
```

This starts the frontend and backend development processes together.

To start them separately:

```bash
npm run dev:frontend
```

```bash
npm run dev:backend
```

---

## 🧪 Available Scripts

Run these commands from the project root.

| Command | Description |
|---|---|
| `npm run dev` | Start frontend and backend |
| `npm run dev:frontend` | Start frontend |
| `npm run dev:backend` | Start backend |
| `npm run build` | Build frontend for production |
| `npm run lint` | Run frontend linting |
| `npm test` | Run frontend and backend tests |

---

## 🔒 Security

- Passwords are hashed before storage.
- Authentication is handled using JWT.
- Environment variables are used for sensitive configuration.
- Backend middleware provides request protection and security controls.

---

## 🛣️ Future Improvements

- Enhanced learning analytics and progress visualization.
- Additional productivity and study management tools.
- Integration with external coding platforms.
- Further personalization and learning insights.

---

## 👨‍💻 Author

**Shivang Singh**

B.Tech – CSE
Maulana Azad National Institute of Technology (MANIT), Bhopal

[GitHub](https://github.com/Shivang013)

---

<p align="center">
  Built with ❤️ to make learning more organized and productive.
</p>
