import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import "./App.css";
import Chat from './chat';
import AICommentary from './AICommentary';
import { SERVER } from './config';
import LiveDemo from './LiveDemo';
import OverPrediction from './OverPrediction';
import DemoChat from './DemoChat';
const API = `${SERVER}/api`;
const SOCKET_URL = SERVER || window.location.origin;

function App() {
  const [token, setToken] = useState(localStorage.getItem("cricketToken") || "");
  const [page, setPage] = useState("login");
  const [authMode, setAuthMode] = useState("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [match, setMatch] = useState(null);
  const [teamA, setTeamA] = useState("India");
  const [teamB, setTeamB] = useState("Australia");
  const [overs, setOvers] = useState(20);

  const [predictedWinner, setPredictedWinner] = useState("India");
  const [predictedRuns, setPredictedRuns] = useState(150);

  const [predictions, setPredictions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [user, setUser] = useState(null);

  async function apiRequest(endpoint, method = "GET", body = null) {
    const headers = { "Content-Type": "application/json" };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API}${endpoint}`, {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {})
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error || "Something went wrong");
    }

    return data;
  }

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      }).then(async response => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Registration failed");
        }
        return data;
      });

      setMessage("Registration successful! Please login.");
      setAuthMode("login");
      setPassword("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      const receivedToken = data.token || data.accessToken;

      if (!receivedToken) {
        throw new Error("Login response mein token nahi mila.");
      }

      localStorage.setItem("cricketToken", receivedToken);
      setToken(receivedToken);
      setUser(data.user || null);
      setPage("dashboard");
      setMessage("");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("cricketToken");
    setToken("");
    setUser(null);
    setMatch(null);
    setPage("login");
    setAuthMode("login");
    setMessage("You have been logged out.");
  }

  async function loadMatch() {
    try {
      const data = await apiRequest("/matches");
      const matches = (Array.isArray(data) ? data : data.matches || []).filter((m) => m._id);

      if (matches.length > 0) {
        const latest = matches[matches.length - 1];
        setMatch(latest);
        setPredictedWinner(latest.teamA || "India");
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function createMatch() {
    try {
      setLoading(true);
      const data = await apiRequest("/matches", "POST", {
        teamA,
        teamB,
        totalOvers: Number(overs)
      });

      const newMatch = data.match || data;
      setMatch(newMatch);
      setPredictedWinner(newMatch.teamA || teamA);

      await apiRequest(`/simulations/${newMatch._id}/start`, "POST");
      setMessage("Match created and simulation started!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function startSimulation() {
    if (!match?._id) return;

    try {
      await apiRequest(`/simulations/${match._id}/start`, "POST");
      setMessage("Simulation started.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function stopSimulation() {
    if (!match?._id) return;

    try {
      await apiRequest(`/simulations/${match._id}/stop`, "POST");
      setMessage("Simulation stopped.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadPredictions() {
    try {
      const data = await apiRequest("/predictions/my");
      setPredictions(Array.isArray(data) ? data : data.predictions || []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function loadLeaderboard() {
    try {
      const data = await apiRequest("/predictions/leaderboard");
      setLeaderboard(data.leaderboard || []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function submitPrediction(e) {
    e.preventDefault();

    if (!match?._id) {
      setMessage("Please create or select a match first.");
      return;
    }

    try {
      await apiRequest("/predictions", "POST", {
        matchId: match._id,
        predictedWinner,
        predictedRuns: Number(predictedRuns)
      });

      setMessage("Prediction submitted successfully!");
      loadPredictions();
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    if (!token) return;

    setPage("dashboard");
    loadMatch();
    loadPredictions();
    loadLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!token || !match?._id) return;

    const socket = io(SOCKET_URL);

    socket.on("connect", () => {
      socket.emit("joinMatch", {
        matchId: match._id,
        lastBall: match.history?.length || 0
      });
    });

    socket.on("scoreUpdate", data => {
      const updatedMatch = data.match || data;
      if (updatedMatch._id === match._id) {
        setMatch(updatedMatch);
      }
    });

    socket.on("missedUpdates", data => {
      if (data.match) setMatch(data.match);
    });

    socket.on("matchCompleted", data => {
      if (data.match) setMatch(data.match);
      loadPredictions();
      loadLeaderboard();
    });

    return () => socket.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, match?._id]);

  if (!token || page !== "dashboard") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand-icon">🏏</div>
          <h1>Cricket Ball Simulator</h1>
          <p className="subtitle">
            Experience live cricket, predictions and leaderboard.
          </p>

          <div className="auth-tabs">
            <button
              className={authMode === "login" ? "selected" : ""}
              onClick={() => {
                setAuthMode("login");
                setMessage("");
              }}
            >
              Login
            </button>
            <button
              className={authMode === "register" ? "selected" : ""}
              onClick={() => {
                setAuthMode("register");
                setMessage("");
              }}
            >
              Register
            </button>
          </div>

          <form onSubmit={authMode === "login" ? handleLogin : handleRegister}>
            {authMode === "register" && (
              <label>
                Full Name
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />
              </label>
            )}

            <label>
              Email Address
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </label>

            <button className="primary-btn" type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : authMode === "login"
                ? "Login to Dashboard"
                : "Create Account"}
            </button>
          </form>

          {message && <p className="message">{message}</p>}

          <p className="switch-text">
            {authMode === "login"
              ? "New here? Create an account using Register."
              : "Already registered? Switch to Login."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span>🏏</span>
          <div>
            <h2>Cricket Ball Simulator</h2>
            <small>Live Cricket Experience</small>
          </div>
        </div>
        <button className="logout-btn" onClick={logout}>Logout</button>
      </header>

      <nav className="navigation">
        {["dashboard", "predictions", "leaderboard"].map(tab => (
          <button
            key={tab}
            className={activeTab === tab ? "nav-active" : ""}
            onClick={() => {
              setActiveTab(tab);
              if (tab === "predictions") loadPredictions();
              if (tab === "leaderboard") loadLeaderboard();
            }}
          >
            {tab === "dashboard"
              ? "Live Match"
              : tab === "predictions"
              ? "My Predictions"
              : "Leaderboard"}
          </button>
        ))}
                <button
          className={activeTab === "demo" ? "nav-active" : ""}
          onClick={() => setActiveTab("demo")}
        >
          Demo Match
        </button>
      </nav>

      <main className="main-content">
        {message && <div className="notice">{message}</div>}
        

        {loading && (
    <div className="loading-message" role="status">
        Loading, please wait...
    </div>
)}
        {activeTab === "demo" && (
          <>
            <LiveDemo />
            <OverPrediction token={token} />
            <DemoChat token={token} />
          </>
        )}
        {activeTab === "dashboard" && (
          <>
            <section className="welcome-section">
              <div>
                <p className="eyebrow">MATCH CENTER</p>
                <h1>Live Cricket Dashboard</h1>
                <p>Follow every ball and track your match predictions.</p>
              </div>
              <span className="live-pill">
                {match?.status === "COMPLETED" ? "COMPLETED" : match?.status || "READY"}
              </span>
            </section>

            <section className="create-panel">
              <h3>Create New Match</h3>
              <div className="match-form">
                <input value={teamA} onChange={e => setTeamA(e.target.value)} placeholder="Team A" />
                <input value={teamB} onChange={e => setTeamB(e.target.value)} placeholder="Team B" />
                <input type="number" min="1" max="50" value={overs} onChange={e => setOvers(e.target.value)} />
                <button className="primary-btn" onClick={createMatch} disabled={loading}>
                  Create & Start
                </button>
              </div>
            </section>

            {match ? (
              <>
                <section className="score-card">
                  <div className="score-heading">
                    <div>
                      <p className="eyebrow">CURRENT MATCH</p>
                      <h2>{match.teamA} vs {match.teamB}</h2>
                    </div>
                    <span className="status-tag">{match.status}</span>
                  </div>

                  <div className="score-main">
                    <div className="score-number">
                      {match.runs ?? 0}<span>/{match.wickets ?? 0}</span>
                    </div>
                    <p className="overs-text">
                      {Math.floor((match.legalBalls || match.balls || 0) / 6)}.
                      {(match.legalBalls || match.balls || 0) % 6} Overs
                    </p>
                  </div>

                  <div className="score-stats">
                    <div><small>Run Rate</small><strong>
                      {((match.runs || 0) / Math.max((match.legalBalls || 0) / 6, 1)).toFixed(2)}
                    </strong></div>
                    <div><small>Extras</small><strong>{match.extras || 0}</strong></div>
                    <div><small>Total Overs</small><strong>{match.totalOvers || 20}</strong></div>
                  </div>

                  <div className="simulation-actions">
                    <button className="primary-btn" onClick={startSimulation}>Resume / Start</button>
                    <button className="secondary-btn" onClick={stopSimulation}>Stop Simulation</button>
                  </div>
                </section>

                <section className="create-panel">
                  <h3>Make Your Prediction</h3>
                  <form className="prediction-form" onSubmit={submitPrediction}>
                    <label>
                      Predicted Winner
                      <select value={predictedWinner} onChange={e => setPredictedWinner(e.target.value)}>
                        <option value={match.teamA}>{match.teamA}</option>
                        <option value={match.teamB}>{match.teamB}</option>
                      </select>
                    </label>
                    <label>
                      Predicted Runs
                      <input type="number" min="0" value={predictedRuns} onChange={e => setPredictedRuns(e.target.value)} />
                    </label>
                    <button className="primary-btn" type="submit">Submit Prediction</button>
                  </form>
                </section>
              </>
            ) : (
              <section className="empty-state">
                <h3>No match available</h3>
                <p>Create a match to start the cricket simulation.</p>
              </section>
            )}
            {match && (
  <>
    <AICommentary
      matchId={match._id}
      token={token}
    />

    <Chat
      matchId={match._id}
      token={token}
    />
  </>
)}
          </>
        )}

        {activeTab === "predictions" && (
          <section className="content-panel">
            <h1>My Predictions</h1>
            {predictions.length === 0 ? (
              <p className="empty-text">No predictions found yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Match</th>
                      <th>Predicted Winner</th>
                      <th>Predicted Runs</th>
                      <th>Points</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {predictions.map((item, index) => (
                      <tr key={item._id || index}>
                        <td>{item.matchId?.teamA || item.match?.teamA || "Match" } vs {item.matchId?.teamB || item.match?.teamB || ""}</td>
                        <td>{item.predictedWinner}</td>
                        <td>{item.predictedRuns}</td>
                        <td>{item.points ?? 0}</td>
                        <td>{item.isEvaluated ? "Evaluated" : "Pending"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "leaderboard" && (
          <section className="content-panel">
            <h1>Leaderboard</h1>
            {leaderboard.length === 0 ? (
              <p className="empty-text">No evaluated predictions yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>User</th>
                      <th>Total Points</th>
                      <th>Predictions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((item, index) => (
                      <tr key={item._id || index}>
                        <td>#{item.rank || index + 1}</td>
                        <td>{item.name || item.email || item.user?.name || "User"}</td>
                        <td><strong>{item.totalPoints ?? item.points ?? 0}</strong></td>
                        <td>{item.totalPredictions ?? item.predictions ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;