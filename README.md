# Krikbuzz Live 🏏

A real-time cricket match centre built using the MERN stack, featuring live scores, ball-by-ball updates, AI-powered commentary, match predictions, leaderboard and fan chat.

## 🚀 Features

### Fan Dashboard
- Live cricket scoreboard with runs, wickets, overs and run rate.
- Real-time ball-by-ball updates using WebSockets.
- AI-generated cricket commentary using Google Gemini.
- Match predictions with points-based scoring.
- Fan leaderboard based on prediction points.
- Live fan chat with AI moderation.
- Ask the Match AI assistant for match-related information.

### Admin Dashboard
- Admin authentication and dashboard.
- Demo match monitoring.
- Match simulation control.

### Backend
- REST API using Node.js and Express.
- MongoDB Atlas database using Mongoose.
- JWT-based authentication.
- Password hashing using bcrypt.
- WebSocket server for real-time updates.
- Ball simulator generating deliveries automatically.
- Gemini AI integration for commentary, moderation and match questions.

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-time communication | WebSocket (`ws`) |
| AI integration | Google Gemini API |
| API testing | Postman |
| Version control | Git, GitHub |

## 📁 Project Structure

```text
krikbuzz-live/
├── client/
│   ├── images/
│   ├── public/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
│
├── server/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       ├── websocket/
│       └── server.js
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/jahnavi-gottam/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend:

```bash
npm run dev
```

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the Vite URL displayed in your terminal, usually:

`http://localhost:5173`

## 🔌 API Endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check server health |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Login |
| GET | `/api/matches` | Get matches |
| GET | `/api/matches/:id/balls?since=0` | Get ball history |
| POST | `/api/matches/:id/prediction` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard |
| POST | `/api/matches/:id/chat` | Send chat message |
| GET | `/api/matches/:id/chat` | Get chat messages |
| POST | `/api/matches/:id/ask` | Ask the AI assistant |
| POST | `/api/matches/:id/simulate` | Admin simulation control |

Protected endpoints require a JWT bearer token.

## 🔴 WebSocket

WebSocket endpoint:

```text
ws://localhost:5000/ws?matchId=demo&since=0
```

The server broadcasts ball and chat events to connected clients.

Each ball delivery includes a sequence number (`seq`) to support ordered updates and reconnection replay.

## 🤖 AI Integration

Google Gemini is used for:

- Generating cricket commentary.
- Moderating fan chat messages.
- Answering questions using recent match data.

The Gemini API key must be configured in the backend `.env` file.

## 🗄️ Database Models

- User
- Match
- Ball
- Prediction
- Chat

MongoDB stores user accounts, match information, ball deliveries, predictions and chat messages.

## 🧪 Testing

The following functionality has been tested locally:

- User signup and login.
- JWT authentication.
- Match and ball APIs.
- WebSocket live updates and replay.
- Prediction submission and leaderboard.
- Fan chat and AI moderation.
- AI commentary.
- Ask the Match.
- Admin dashboard and simulation endpoint.

## 🔐 Security

- Passwords are hashed before database storage.
- JWT authentication protects user-specific endpoints.
- API keys and database credentials are stored in environment variables.
- Never commit `.env` or private credentials to GitHub.

## 👩‍💻 Author

**Jahnavi Gottam**

GitHub: https://github.com/jahnavi-gottam

---

*Developed as a Full Stack Developer project using React, Node.js, Express, MongoDB and Google Gemini AI.*