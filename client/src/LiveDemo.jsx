import { useEffect, useState } from 'react';
import { SERVER } from './config';

const WS_URL = (SERVER || window.location.origin).replace(/^http/, 'ws');
// Team 1 bats in innings 1, team 2 bats in innings 2 (same order as the server)
const TEAMS = ['Mumbai Mavericks', 'Delhi Dynamos'];

function ballMark(ball) {
  if (ball.wicket) return 'W';
  if (ball.extra === 'wide') return 'Wd';
  return String(ball.runs);
}

function ballClass(ball) {
  if (ball.wicket) return 'mark wicket';
  if (ball.runs === 4 || ball.runs === 6) return 'mark boundary';
  return 'mark';
}

function LiveDemo() {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('Connecting...');
  // Pause freezes only this screen, the match keeps running for everyone
  const [frozen, setFrozen] = useState(null);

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
        setStatus('Reconnecting...');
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

  const shown = frozen || balls;
  const latest = shown[0];
  const batting = latest ? latest.innings - 1 : 0;

  return (
    <section aria-label="Live demo match">
      <div className="scorecard">
        <div className="score-top">
          <span>Demo match · T20</span>
          <span role="status" className="status">{frozen ? 'Paused' : status}</span>
        </div>
        <h2 className="teams">{TEAMS[0]} <span>vs</span> {TEAMS[1]}</h2>
        {!latest && <p>Waiting for the next ball...</p>}
        {latest && (
          <>
            <p className="batting">{TEAMS[batting]} batting · Innings {latest.innings}</p>
            <p className="score" aria-live="polite">
              {latest.totalRuns}/{latest.totalWickets}
              <small> ({latest.overs} / 20 ov)</small>
            </p>
            <p className="meta">
              Run rate {latest.runRate} · {latest.batter} facing {latest.bowler}
            </p>
            <div className="marks" aria-label="Recent balls, oldest first">
              {[...shown].reverse().slice(-8).map((ball) => (
                <span key={ball.seq} className={ballClass(ball)}>{ballMark(ball)}</span>
              ))}
            </div>
            <button type="button" className="pause" onClick={() => setFrozen(frozen ? null : balls)}>
              {frozen ? '▶ Resume' : '⏸ Pause'}
            </button>
          </>
        )}
      </div>

      <div className="card">
        <h2>Ball by ball</h2>
        {!latest && <p className="hint">No balls yet.</p>}
        <ul className="feed">
          {shown.map((ball) => (
            <li key={ball.seq}>
              <span className={ballClass(ball)}>{ballMark(ball)}</span>
              <div>
                <strong>{ball.over}.{ball.ball}</strong> {ball.bowler} to {ball.batter}
                {ball.commentary && <p>{ball.commentary}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default LiveDemo;