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
    <section aria-label="Over predictions" style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 }}>
      <h2 style={{ marginTop: 0 }}>Predict the next over</h2>
      {!open && <p>Loading...</p>}
      {open && (
        <>
          <p>Innings {open.innings}, over {open.over}: how many runs?</p>
          {['0-5', '6-10', '11+'].map((bucket) => (
            <button key={bucket} onClick={() => predict(bucket)} style={{ marginRight: 8, padding: '10px 18px' }}>
              {bucket}
            </button>
          ))}
        </>
      )}
      <p role="status">{message}</p>
      <h3>Leaderboard</h3>
      {rows.length === 0 && <p>No predictions yet.</p>}
      <ol>
        {rows.map((row) => (
          <li key={row.userId}>{row.name}: {row.points} pts ({row.predictions} predictions)</li>
        ))}
      </ol>
    </section>
  );
}

export default OverPrediction;