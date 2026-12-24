import { useState } from 'react';
import './App.css';
import { SERVER } from './config';
import LiveDemo from './LiveDemo';
import OverPrediction from './OverPrediction';
import DemoChat from './DemoChat';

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
      <main className="auth-page">
        <div className="auth-card">
          <h1>Krikbuzz Live</h1>
          <p className="subtitle">Live score, predictions and fan chat.</p>
          <div className="auth-tabs">
            <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>Login</button>
            <button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => setMode('signup')}>Register</button>
          </div>
          <form onSubmit={submit}>
            {mode === 'signup' && (
              <label>Name<input name="name" value={form.name} onChange={change} required /></label>
            )}
            <label>Email<input name="email" type="email" value={form.email} onChange={change} required /></label>
            <label>Password<input name="password" type="password" value={form.password} onChange={change} required minLength={8} /></label>
            <button className="primary-btn" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
            </button>
          </form>
          {message && <p className="message" role="alert">{message}</p>}
        </div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><span aria-hidden="true">🏏</span><h2>Krikbuzz Live</h2></div>
        <button className="logout-btn" onClick={logout}>Logout</button>
      </header>
      <main className="main-content">
        <nav className="tabs" aria-label="Sections">
          {[['live', 'Live'], ['predict', 'Predict'], ['chat', 'Chat & Ask']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>
        {/* Hidden, not removed, so the live connection stays open */}
        <div hidden={tab !== 'live'}><LiveDemo /></div>
        <div hidden={tab !== 'predict'}><OverPrediction token={token} /></div>
        <div hidden={tab !== 'chat'}><DemoChat token={token} /></div>
      </main>
    </div>
  );
}

export default App;