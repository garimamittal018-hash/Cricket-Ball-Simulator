import { useState } from 'react';
import './App.css';
import { SERVER } from './config';
import LiveDemo from './LiveDemo';
import OverPrediction from './OverPrediction';
import DemoChat from './DemoChat';

const TABS = [['live', 'Live Match'], ['predict', 'My Predictions'], ['board', 'Leaderboard']];

function App() {
  const [token, setToken] = useState(localStorage.getItem('cricketToken') || '');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('live');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const path = mode === 'login' ? 'login' : 'signup';
      const response = await fetch(`${SERVER}/api/auth/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      localStorage.setItem('cricketToken', data.token);
      setToken(data.token);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('cricketToken');
    setToken('');
  };

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand-icon" aria-hidden="true">🏏</div>
          <h1>Cricket Ball Simulator</h1>
          <p className="subtitle">Experience live cricket, predictions and leaderboard.</p>
          <div className="auth-tabs">
            <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>Login</button>
            <button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => setMode('signup')}>Register</button>
          </div>
          <form onSubmit={submit}>
            {mode === 'signup' && (
              <label>Full Name<input name="name" value={form.name} onChange={change} required /></label>
            )}
            <label>Email Address<input name="email" type="email" value={form.email} onChange={change} required /></label>
            <label>Password<input name="password" type="password" value={form.password} onChange={change} required minLength={8} /></label>
            <button className="primary-btn" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Login to Dashboard' : 'Create Account'}
            </button>
          </form>
          {message && <p className="message" role="alert">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span aria-hidden="true">🏏</span>
          <div><h2>Cricket Ball Simulator</h2><small>Live Cricket Experience</small></div>
        </div>
        <button className="logout-btn" onClick={logout}>Logout</button>
      </header>
      <nav className="navigation">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'nav-active' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <main className="main-content">
        {/* Hidden, not removed, so the live connection stays open */}
        <div hidden={tab !== 'live'}>
          <p className="eyebrow">MATCH CENTER</p>
          <h1>Live Cricket Dashboard</h1>
          <div className="live-grid">
            <div><LiveDemo /></div>
            <div><DemoChat token={token} /></div>
          </div>
        </div>
        {tab === 'predict' && <OverPrediction token={token} view="predict" />}
        {tab === 'board' && <OverPrediction token={token} view="board" />}
      </main>
    </div>
  );
}

export default App;