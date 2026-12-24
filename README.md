🏏 Cricket Ball Simulator
Live Demo Link: https://krikbuzz-live-kllw.onrender.com

A real-time cricket match simulation application built using Node.js, Express.js, MongoDB, React, and Socket.IO. The application simulates cricket matches without using any external cricket API and provides live scores, predictions, leaderboard, real-time chat, and AI-powered commentary.

🚀 Project Overview

Cricket Ball Simulator generates a cricket delivery every 3 seconds and updates the match score in real time. Match data is stored in MongoDB, and users can participate through predictions, chat, and AI-powered match assistance.

✨ Features

M1 – Authentication and User Roles

- User Registration and Login.
- JWT-based authentication.
- Admin and User roles.
- Protected API routes.

M2 – Live Cricket Feed and Scorecard

- Automatic ball simulation every 3 seconds.
- Cricket scoring rules.
- Runs, wickets, extras, and legal overs.
- MongoDB persistence.
- Real-time updates using Socket.IO.
- Reconnection and missed update recovery.

M3 – Predictions and Leaderboard

- Submit match predictions.
- Predict match winner and runs.
- Automatic prediction evaluation.
- Points calculation.
- Leaderboard and user prediction history.

M4 – Real-Time Chat

- Match-based live chat.
- Socket.IO messaging.
- Chat history stored in MongoDB.
- Rate limiting.
- AI-based message moderation.

M5 – AI Commentary and Ask the Match

- Automatic AI-generated ball commentary.
- Commentary persistence.
- AI-powered match questions and answers.
- Match-data-grounded responses.
- Groq API integration.

M6 – Responsive Design and Accessibility

- Responsive user interface.
- Login and registration validation.
- Prediction and chat validation.
- Loading and error states.
- Keyboard accessibility.

M7 – Quality Assurance and Testing

- API testing.
- Authentication and authorization testing.
- Match simulation testing.
- Socket.IO reconnection testing.
- Error handling and recovery testing.
- Regression testing.

🛠️ Technologies Used

Technology| Purpose
React + Vite| Frontend
Node.js| Backend runtime
Express.js| REST APIs
MongoDB| Database
Mongoose| Database modeling
Socket.IO| Real-time communication
JWT| Authentication
Groq API| AI commentary and match assistant
Postman| API testing
Git & GitHub| Version control

📁 Project Structure

Cricket-Ball-Simulator/
│
├── controllers/
├── middleware/
├── models/
├── routes/
├── services/
│
├── client/
│   ├── public/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── chat.jsx
│       └── AICommentary.jsx
│
├── server.js
├── package.json
├── .gitignore
├── .env.example
└── README.md

⚙️ Installation and Setup

Prerequisites

- Node.js
- MongoDB
- MongoDB Compass (optional)
- Git
- Groq API Key

1. Clone the Repository

git clone https://github.com/mittal018-hash/Cricket-Ball-Simulator.git

2. Open the Project

cd Cricket-Ball-Simulator

3. Install Backend Dependencies

npm install

4. Configure Environment Variables

Create a ".env" file in the project root.

PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/cricketDB
JWT_SECRET=your_jwt_secret
GROQ_API_KEY=your_groq_api_key

Use your own secret and API key. Never upload ".env" to GitHub.

5. Start the Backend

npm run dev

Backend runs at:

"http://localhost:5000"

6. Install Frontend Dependencies

Open another terminal:

cd client
npm install

7. Start the Frontend

npm run dev

Open the local URL displayed in the terminal, usually:

"http://localhost:5173"

🔗 Main API Endpoints

Method| Endpoint| Purpose
POST| "/api/auth/register"| Register user
POST| "/api/auth/login"| Login
GET| "/api/auth/me"| Get logged-in user
GET| "/api/admin/dashboard"| Admin dashboard
GET| "/api/matches"| Get matches
POST| "/api/matches"| Create match
POST| "/api/simulations/:id/start"| Start simulation
POST| "/api/simulations/:id/stop"| Stop simulation
POST| "/api/predictions"| Submit prediction
GET| "/api/predictions/my"| My predictions
GET| "/api/predictions/leaderboard"| Leaderboard
GET| "/api/chat/:matchId"| Get chat history
POST| "/api/chat"| Send chat message
GET| "/api/ai/commentary/:matchId"| Get AI commentary
POST| "/api/ai/ask"| Ask the Match

🧪 Testing

The project was tested using Postman and browser-based functional testing.

Testing areas include:

- Authentication and authorization.
- Match creation and simulation.
- Cricket scoring and overs.
- Prediction evaluation and leaderboard.
- Chat moderation and rate limiting.
- AI commentary and Ask the Match.
- Socket.IO reconnection and missed updates.
- Responsive design and accessibility.
- Error handling and regression testing.

🔒 Security

- JWT-based authentication.
- Role-based authorization.
- Protected routes.
- Chat rate limiting.
- Environment variables for API keys and secrets.

👨‍💻 Author

Cricket Ball Simulator Project

Built using React, Node.js, Express.js, MongoDB, Socket.IO, and Groq AI.

📌 Important Note

This project uses a custom cricket ball simulation engine. It does not depend on any external live cricket API.
