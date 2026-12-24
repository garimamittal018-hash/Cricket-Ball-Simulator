import { useEffect, useState } from 'react';
import { SERVER } from './config';

const API = `${SERVER}/api`;

function AICommentary({ matchId, token }) {
    const [commentary, setCommentary] = useState([]);
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!matchId || !token) return;

        const loadCommentary = async () => {
            try {
                const response = await fetch(
                    `${API}/ai/commentary/${matchId}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (response.ok) {
                    setCommentary(data.commentary || []);
                }
            } catch (err) {
                setError('Unable to load commentary.');
            }
        };

        loadCommentary();
        const interval = setInterval(loadCommentary, 3000);

        return () => clearInterval(interval);
    }, [matchId, token]);

    const askQuestion = async (e) => {
        e.preventDefault();

        if (!question.trim()) return;

        setLoading(true);
        setAnswer('');
        setError('');

        try {
            const response = await fetch(`${API}/ai/ask`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    matchId,
                    question
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to get answer.');
            }

            setAnswer(data.answer);
            setQuestion('');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="content-panel ai-panel">
            <h2>AI Match Assistant</h2>

            <h3>AI Ball Commentary</h3>

            <div className="ai-commentary-list">
                {commentary.length === 0 ? (
                    <p>Commentary will appear when the match starts.</p>
                ) : (
                    commentary.map((item) => (
                        <div key={item._id} className="ai-commentary-item">
                            <strong>Ball {item.ballNumber}</strong>
                            <p>{item.commentary}</p>
                        </div>
                    ))
                )}
            </div>

            <h3>Ask the Match</h3>

            <form onSubmit={askQuestion}>
                <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Example: What is the current score?"
                    maxLength={500}
                />

                <button type="submit" disabled={loading}>
                    {loading ? 'Thinking...' : 'Ask AI'}
                </button>
            </form>

            {answer && (
                <div className="ai-answer">
                    <strong>AI Answer:</strong>
                    <p>{answer}</p>
                </div>
            )}

            {error && <p className="error-message">{error}</p>}
        </section>
    );
}

export default AICommentary;