import './App.css';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

function App() {
  const [match, setMatch] = useState(null);
  const [matchId, setMatchId] = useState(null);
  const [status, setStatus] = useState('Waiting to Start');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    socket.on('scoreUpdate', (data) => {
      setMatch(data);
      setStatus(data.status === 'COMPLETED' ? 'Match Completed' : 'LIVE');
    });

    socket.on('matchCompleted', (data) => {
      setMatch(data);
      setStatus('Match Completed');
    });

    return () => {
      socket.off('scoreUpdate');
      socket.off('matchCompleted');
    };
  }, []);

  const startMatch = async () => {
    try {
      setLoading(true);

      const response = await fetch('http://localhost:5000/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamA: 'India',
          teamB: 'Australia',
          totalOvers: 20
        })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Match creation failed');

      const id = data._id || data.match?._id;
      if (!id) throw new Error('Match ID response mein nahi mila');

      setMatchId(id);
      setMatch(data.match || data);
      setStatus('LIVE');

      const startResponse = await fetch(
        `http://localhost:5000/api/simulation/start/${id}`,
        { method: 'POST' }
      );

      const startData = await startResponse.json();

      if (!startResponse.ok) {
        throw new Error(startData.message || 'Simulation start nahi hui');
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const runs = match?.runs ?? 0;
  const wickets = match?.wickets ?? 0;
  const balls = match?.balls ?? 0;
  const overs = `${Math.floor(balls / 6)}.${balls % 6}`;
  const runRate = balls > 0 ? (runs / (balls / 6)).toFixed(2) : '0.00';
  const history = match?.history || [];
  const lastBall = history.length
    ? history[history.length - 1]
    : null;

  return (
    <div className="app">
      <header className="header">
        <h2>🏏 Cricket Ball Simulator</h2>
        <span className="live-status">● LIVE DEMO</span>
      </header>

      <main className="dashboard">
        <h1>Live Match Dashboard</h1>
        <p className="subtitle">Real-time cricket match simulation</p>

        <section className="score-card">
          <div className="team">
            <h2>India</h2>
            <p className="score">{runs}/{wickets}</p>
            <p>Overs: {overs}</p>
          </div>

          <div className="vs">VS</div>

          <div className="team">
            <h2>Australia</h2>
            <p className="score">Yet to bat</p>
            <p>Target: -</p>
          </div>
        </section>

        <section className="info-grid">
          <div className="info-card">
            <h3>Current Run Rate</h3>
            <h2>{runRate}</h2>
          </div>

          <div className="info-card">
            <h3>Last Ball</h3>
            <h2>
              {lastBall
                ? lastBall.isWicket
                  ? 'WICKET'
                  : `+${lastBall.runs} Runs`
                : '-'}
            </h2>
          </div>

          <div className="info-card">
            <h3>Match Status</h3>
            <h2>{status}</h2>
          </div>
        </section>

        <section className="history-card">
          <h2>Ball-by-Ball Commentary</h2>

          {history.length === 0 ? (
            <p>Match commentary will appear here.</p>
          ) : (
            [...history].reverse().map((ball, index) => (
              <p key={ball._id || index}>
                Ball {ball.ballNumber}: {' '}
                {ball.isWicket ? 'WICKET!' : `${ball.runs} runs`}
              </p>
            ))
          )}
        </section>

        <button onClick={startMatch} disabled={loading || !!matchId}>
          {loading ? 'Starting...' : matchId ? 'Match Started' : 'Start Match'}
        </button>
      </main>
    </div>
  );
}

export default App;