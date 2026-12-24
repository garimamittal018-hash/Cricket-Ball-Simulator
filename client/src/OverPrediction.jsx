import { useEffect, useState } from 'react';
import { SERVER } from './config';

const BASE = `${SERVER}/api/matches/demo`;

function OverPrediction({ token }) {
  const [open, setOpen] = useState(null);
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [a, b] = await Promise.all([
          fetch(`${BASE}/predictions/open`),
          fetch(`${BASE}/leaderboard`)
        ]);
        if (!a.ok || !b.ok) throw new Error();
        setOpen((await a.json()).open);
        setRows((await b.json()).leaderboard);
      } catch {
        setMessage('Could not load predictions. Retrying...');
      }
    };
    load();
    const timer = setInterval(load, 2500);
    return () => clearInterval(timer);
  }, []);

  const predict = async (bucket) => {
    try {
      const response = await fetch(`${BASE}/predictions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ innings: open.innings, over: open.over, bucket })
      });
      const data = await response.json();
      setMessage(response.ok
        ? `Saved: ${bucket} for innings ${open.innings}, over ${open.over}`
        : data.message);
    } catch {
      setMessage('Network error. Try again.');
    }
  };

  return (
    <section aria-label="Over predictions" className="card">
      <h2>Predict the next over</h2>
      <p className="hint">Guess the runs before the over starts. Right range: 10 points. One range away: 3 points.</p>
      {!open && <p>Loading...</p>}
      {open && (
        <>
          <p>Innings {open.innings}, over {open.over}: how many runs?</p>
          {['0-5', '6-10', '11+'].map((bucket) => (
            <button key={bucket} onClick={() => predict(bucket)}>
              {bucket} runs
            </button>
          ))}
        </>
      )}
      <p role="status">{message}</p>
      <h3>🏆 Leaderboard</h3>
      {rows.length === 0 && <p className="hint">No predictions yet. Be the first!</p>}
      {rows.length > 0 && (
        <table>
          <thead><tr><th>Rank</th><th>Fan</th><th>Picks</th><th>Points</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.userId}><td>{row.rank}</td><td>{row.name}</td><td>{row.predictions}</td><td>{row.points}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default OverPrediction;