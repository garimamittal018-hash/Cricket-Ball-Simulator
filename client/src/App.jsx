import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import './App.css';

const API = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

function App() {
  const [token, setToken] = useState(
    localStorage.getItem('cricketToken') || ''
  );
  const [match, setMatch] = useState(null);
  const [teamA, setTeamA] = useState('India');
  const [teamB, setTeamB] = useState('Australia');
  const [overs, setOvers] = useState(20);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [lastBall, setLastBall] = useState(0);

  const [predictedWinner, setPredictedWinner] = useState('India');
  const [predictedRuns, setPredictedRuns] = useState('');
  const [myPredictions, setMyPredictions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState('live');

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        ...headers,
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  };

  const getMatch = async (id) => {
    const data = await apiRequest(`/matches/${id}`);
    const currentMatch = data.match || data;
    setMatch(currentMatch);
    setLastBall(currentMatch.history?.length || 0);
    return currentMatch;
  };

  const loadLatestMatch = async () => {
    try {
      const data = await apiRequest('/matches');
      const matches = Array.isArray(data) ? data : data.matches || [];

      if (matches.length > 0) {
        const latest = matches[matches.length - 1];
        await getMatch(latest._id || latest.id);
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    if (!token) return;

    localStorage.setItem('cricketToken', token);
    loadLatestMatch();

    const socket = io(SOCKET_URL);

    socket.on('connect', () => {
      if (match?._id) {
        socket.emit('joinMatch', {
          matchId: match._id,
          lastBall
        });
      }
    });

    socket.on('scoreUpdate', (data) => {
      const updatedMatch = data.match || data;
      setMatch(updatedMatch);
    });

    socket.on('missedUpdates', (data) => {
      if (data.match) setMatch(data.match);
    });

    socket.on('matchCompleted', (data) => {
      if (data.match) setMatch(data.match);
      setMessage('Match completed!');
    });

    socket.on('simulationStopped', () => {
      setMessage('Simulation stopped');
    });

    socket.on('matchError', (data) => {
      setMessage(data.message || 'Match error');
    });

    return () => socket.disconnect();
  }, [token]);

  useEffect(() => {
    if (match?._id) {
      setPredictedWinner(match.teamA || 'India');
    }
  }, [match?._id]);

  const createAndStartMatch = async () => {
    try {
      setLoading(true);
      setMessage('');

      const data = await apiRequest('/matches', {
        method: 'POST',
        body: JSON.stringify({
          teamA,
          teamB,
          totalOvers: Number(overs)
        })
      });

      const newMatch = data.match || data;
      const matchId = newMatch._id || newMatch.id;

      await apiRequest(`/simulations/${matchId}/start`, {
        method: 'POST'
      });

      await getMatch(matchId);
      setMessage('Match created and simulation started!');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const startSimulation = async () => {
    if (!match?._id) return;

    try {
      await apiRequest(`/simulations/${match._id}/start`, {
        method: 'POST'
      });
      setMessage('Simulation started!');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const stopSimulation = async () => {
    if (!match?._id) return;

    try {
      await apiRequest(`/simulations/${match._id}/stop`, {
        method: 'POST'
      });
      setMessage('Simulation stopped!');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const submitPrediction = async (event) => {
    event.preventDefault();

    try {
      const data = await apiRequest('/predictions', {
        method: 'POST',
        body: JSON.stringify({
          matchId: match._id,
          predictedWinner,
          predictedRuns: Number(predictedRuns)
        })
      });

      setMessage(data.message || 'Prediction submitted successfully!');
      setPredictedRuns('');
      loadMyPredictions();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadMyPredictions = async () => {
    try {
      const data = await apiRequest('/predictions/my');
      setMyPredictions(
        Array.isArray(data) ? data : data.predictions || []
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadLeaderboard = async () => {
    try {
      const data = await apiRequest('/predictions/leaderboard');
      setLeaderboard(
        Array.isArray(data) ? data : data.leaderboard || []
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  const legalBalls = match?.legalBalls ?? match?.balls ?? 0;
  const completedOvers = Math.floor(legalBalls / 6);
  const remainingBalls = legalBalls % 6;
  const runRate = legalBalls > 0
    ? ((match?.runs || 0) / (legalBalls / 6)).toFixed(2)
    : '0.00';

  if (!token) {
    return (
      <div className="app">
        <div className="login-card">
          <h1>Cricket Ball Simulator</h1>
          <p>Enter your JWT token to access the dashboard.</p>
          <input
            type="password"
            placeholder="Paste your Bearer Token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <button onClick={() => {
            localStorage.setItem('cricketToken', token);
            window.location.reload();
          }}>
            Continue
          </button>
          <p>Get the token by logging in through your authentication API.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>🏏 Cricket Ball Simulator</h1>
          <p>Live Cricket Experience</p>
        </div>
        <button className="logout" onClick={() => {
          localStorage.removeItem('cricketToken');
          setToken('');
        }}>
          Logout
        </button>
      </header>

      {message && <div className="message">{message}</div>}

      <nav className="tabs">
        <button
          className={activeTab === 'live' ? 'active' : ''}
          onClick={() => setActiveTab('live')}
        >
          Live Match
        </button>
        <button
          className={activeTab === 'predictions' ? 'active' : ''}
          onClick={() => {
            setActiveTab('predictions');
            loadMyPredictions();
          }}
        >
          My Predictions
        </button>
        <button
          className={activeTab === 'leaderboard' ? 'active' : ''}
          onClick={() => {
            setActiveTab('leaderboard');
            loadLeaderboard();
          }}
        >
          Leaderboard
        </button>
      </nav>

      {activeTab === 'live' && (
        <main>
          <section className="card">
            <h2>Create New Match</h2>
            <div className="match-form">
              <input value={teamA} onChange={(e) => setTeamA(e.target.value)} />
              <input value={teamB} onChange={(e) => setTeamB(e.target.value)} />
              <input
                type="number"
                min="1"
                value={overs}
                onChange={(e) => setOvers(e.target.value)}
              />
              <button onClick={createAndStartMatch} disabled={loading}>
                {loading ? 'Creating...' : 'Create & Start Match'}
              </button>
            </div>
          </section>

          {match && (
            <>
              <section className="score-card">
                <span className="status">{match.status}</span>
                <h2>{match.teamA} vs {match.teamB}</h2>
                <div className="score">
                  {match.runs}/{match.wickets}
                </div>
                <h3>
                  Overs: {completedOvers}.{remainingBalls} / {match.totalOvers}
                </h3>
                <p>Run Rate: {runRate}</p>
                <p>Extras: {match.extras || 0}</p>
                <p>Legal Balls: {legalBalls}</p>
                <div className="actions">
                  <button onClick={startSimulation}>Start Simulation</button>
                  <button className="stop" onClick={stopSimulation}>
                    Stop Simulation
                  </button>
                </div>
              </section>

              <section className="card">
                <h2>Ball-by-Ball Commentary</h2>
                <div className="history">
                  {[...(match.history || [])].reverse().map((ball, index) => (
                    <div className="ball" key={ball._id || index}>
                      Ball {ball.ballNumber}: {ball.isWicket
                        ? 'WICKET'
                        : `${ball.runs} runs`}
                      {ball.extraType ? ` (${ball.extraType})` : ''}
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      )}

      {activeTab === 'predictions' && (
        <main>
          <section className="card">
            <h2>Submit Match Prediction</h2>

            {match && match.status === 'LIVE' ? (
              <form onSubmit={submitPrediction}>
                <p>
                  Match: {match.teamA} vs {match.teamB}
                </p>

                <label>Predicted Winner</label>
                <select
                  value={predictedWinner}
                  onChange={(e) => setPredictedWinner(e.target.value)}
                >
                  <option value={match.teamA}>{match.teamA}</option>
                  <option value={match.teamB}>{match.teamB}</option>
                </select>

                <label>Predicted Runs</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={predictedRuns}
                  onChange={(e) => setPredictedRuns(e.target.value)}
                  placeholder="Enter predicted runs"
                />

                <button type="submit">Submit Prediction</button>
              </form>
            ) : (
              <p>Prediction is available only when a match is LIVE.</p>
            )}
          </section>

          <section className="card">
            <div className="section-heading">
              <h2>My Predictions</h2>
              <button onClick={loadMyPredictions}>Refresh</button>
            </div>

            {myPredictions.length === 0 ? (
              <p>No predictions found.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Match</th>
                      <th>Winner</th>
                      <th>Predicted Runs</th>
                      <th>Points</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myPredictions.map((prediction) => (
                      <tr key={prediction._id}>
                        <td>
                          {prediction.matchId?.teamA || 'Match'} vs{' '}
                          {prediction.matchId?.teamB || ''}
                        </td>
                        <td>{prediction.predictedWinner}</td>
                        <td>{prediction.predictedRuns}</td>
                        <td>{prediction.points}</td>
                        <td>
                          {prediction.isEvaluated ? 'Evaluated' : 'Pending'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      )}

      {activeTab === 'leaderboard' && (
        <main>
          <section className="card">
            <div className="section-heading">
              <h2>🏆 Leaderboard</h2>
              <button onClick={loadLeaderboard}>Refresh</button>
            </div>

            {leaderboard.length === 0 ? (
              <p>No evaluated predictions available yet.</p>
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
                    {leaderboard.map((user, index) => (
                      <tr key={user._id || index}>
                        <td>{user.rank || index + 1}</td>
                        <td>{user.name || user.email || 'User'}</td>
                        <td>{user.totalPoints ?? user.points ?? 0}</td>
                        <td>{user.totalPredictions ?? user.predictions ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;