# Architecture

```mermaid
flowchart LR
  Sim[Demo simulator] --> DB[(MongoDB)]
  Sim --> Hub[WebSocket hub /ws]
  Hub --> Web[React client]
  Web -->|REST| API[Express API]
  API --> DB
  API --> LLM[Groq]
  Sim --> LLM
```

## Data model
- users: name, email, password hash, role (fan or admin)
- balls: matchId, seq (unique per match), innings, over, batter, bowler, runs, wicket, totals, commentary
- overpredictions: userId, matchId, game, innings, over (unique together), bucket, points
- demochats: matchId, userId, name, text
- matches: matches created by hand in the Live Match tab

## Key decisions
- **Missed balls:** the client sends its last seq. The server holds new balls in a queue, sends the stored ones first, then the queue.
- **No invented stats:** code calculates all totals. An AI answer with a number not found in them is replaced by a refusal.
- **Never blocking the feed:** commentary and scoring are not awaited by the simulator.
- **Double predictions:** blocked by a unique database index.

## Trade-offs and limits
- One server instance. Sockets and chat rate limits live in memory.
- The free LLM quota cannot cover every ball, so most lines are templates.
- The older Live Match tab still uses Socket.IO and is separate from the demo match.

## What breaks first at 100,000 fans
The single Node process: it holds every socket and sends each ball in a loop. Reconnect storms then load MongoDB. The fix is several instances with Redis pub/sub, recent balls cached in memory, and polling endpoints cached.