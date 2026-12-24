import { useEffect, useState } from 'react';
import { SERVER } from './config';

const WS_URL = (SERVER || window.location.origin).replace(/^http/, 'ws');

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
    <section aria-label="Live demo match" style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 }}>
      <h2 style={{ marginTop: 0 }}>Demo match</h2>
      <p role="status">{status}</p>
      {!latest && <p>Waiting for the next ball...</p>}
      {latest && (
        <>
          <p aria-live="polite" style={{ fontSize: 32, fontWeight: 800, margin: 0 }}>
            {latest.totalRuns}/{latest.totalWickets} ({latest.overs} ov)
          </p>
          <p>Innings {latest.innings} · Run rate {latest.runRate}</p>
          <ul style={{ paddingLeft: 18 }}>
            {balls.map((ball) => (
              <li key={ball.seq}>
                {ball.over}.{ball.ball} {ball.bowler} to {ball.batter}: {ballText(ball)}
                {ball.commentary && <div style={{ color: '#56685d' }}>{ball.commentary}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default LiveDemo;