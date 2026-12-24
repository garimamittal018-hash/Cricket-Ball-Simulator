# Krikbuzz Live

A live cricket match centre with AI.

Live: https://krikbuzz-live-kllw.onrender.com (open the **Demo Match** tab)

## Setup
Needs Node.js 22, MongoDB and a Groq API key.

    npm install
    npm --prefix client install
    cp .env.example .env    # set MONGO_URI, JWT_SECRET, GROQ_API_KEY
    npm run dev             # API on port 5000
    npm --prefix client run dev

## Tests

    npm test                                    # unit tests
    BASE_URL=http://localhost:5000 npm test     # adds contract tests

## Test logins

| Role | Email | Password |
|---|---|---|
| Admin | ad@gmail.com | 11111111 |
| Fan | fa@gmail.com | 22222222 |

## Feature status

| Feature | Status |
|---|---|
| Signup, login, fan and admin roles | Done |
| Demo match, sequenced balls, replay over /ws | Done |
| Over predictions and leaderboard (demo match) | Done |
| Fan chat, rate limit, AI moderation (demo match) | Done |
| Ask the match (demo match) | Done |
| AI commentary | Partial: at most one LLM line per 10 s, other balls use a template |
| Redis scaling, innings summary, PWA, push, voice | Not done |

## AI usage log
- Claude (chat): reviewed the first version against the problem statement; wrote most of the code for the demo match, WebSocket replay, predictions, chat, Ask, commentary, tests and these documents; helped with deployment errors. I pasted, pushed, deployed and checked it on the live link.
- Groq (gpt-oss models): commentary, moderation and Ask inside the app.
