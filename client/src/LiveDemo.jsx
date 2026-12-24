import { useEffect, useState } from 'react';
import { SERVER } from './config';

const WS_URL = (SERVER || window.location.origin).replace(/^http/, 'ws');

// Team 1 bats in innings 1, team 2 in innings 2 (same order as the server)
const TEAMS = ['Mumbai Mavericks', 'Delhi Dynamos'];

function ballText(ball) {
  if (ball.wicket) return 'WICKET';
  if (ball.extra === 'wide') return 'Wide';
  return `${ball.runs} run(s)`;
}

function LiveDemo() {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    let socket;
    let timer;
    let lastSeq = null;
    let closed = false;

    const connect = () => {
      // After a drop, ask the server for everything after the last ball we saw
      const since = lastSeq === null ? '' : `&since=${lastSeq}`;
      socket = new WebSocket(`${WS_URL}/ws?matchId=demo${since}`);
      socket.onopen = () => setStatus('Live');
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'ball') {
          lastSeq = data.seq;
          setBalls((old) => [data, ...old].slice(0, 12));
        }
        if (data.type === 'commentary') {
          setBalls((old) => old.map((ball) =>
            ball.seq === data.seq ? { ...ball, commentary: data.text } : ball));
        }
      };
      socket.onclose = () => {
        if (closed) return;
        setStatus('Connection lost. Reconnecting...');
        timer = setTimeout(connect, 2000);
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      socket.close();
    };
  }, []);

  const latest = balls[0];

  return (
    <>
      <section className="score-card" aria-label="Live demo match">
        <p className="eyebrow">CURRENT MATCH · <span role="status">{status}</span></p>
        <h2>{TEAMS[0]} vs {TEAMS[1]}</h2>
        {!latest && <p>Waiting for the next ball...</p>}
        {latest && (
          <>
            <p className="big-score" aria-live="polite">{latest.totalRuns}<span>/{latest.totalWickets}</span></p>
            <p className="center">{latest.overs} Overs</p>
            <div className="stats-row">
              <div><small>Batting</small><strong>{TEAMS[latest.innings - 1]}</strong></div>
              <div><small>Innings</small><strong>{latest.innings}</strong></div>
              <div><small>Run Rate</small><strong>{latest.runRate}</strong></div>
              <div><small>Total Overs</small><strong>20</strong></div>
            </div>
          </>
        )}
      </section>
      <section className="panel" aria-label="Ball by ball commentary">
        <h2>Ball by ball commentary</h2>
        {!latest && <p>No balls yet.</p>}
        <ul className="ball-list">
          {balls.map((ball) => (
            <li key={ball.seq}>
              <strong>{ball.over}.{ball.ball}</strong> {ball.bowler} to {ball.batter}: {ballText(ball)}
              {ball.commentary && <p>{ball.commentary}</p>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default LiveDemo;