import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { SERVER } from './config';

const API = `${SERVER}/api`;
const SOCKET_URL = SERVER || window.location.origin;

export default function Chat({ matchId, token }) {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);

    useEffect(() => {
        if (!matchId || !token) return;

        let active = true;

        const loadHistory = async () => {
            try {
                const response = await fetch(
                    `${API}/chat/${matchId}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message);
                }

                if (active) {
                    setMessages(data.messages || []);
                }
            } catch (err) {
                if (active) setError(err.message);
            }
        };

        loadHistory();

        const socket = io(SOCKET_URL);

        socket.on('connect', () => {
            socket.emit('joinChatRoom', { matchId });
        });

        socket.on('newChatMessage', newMessage => {
            if (newMessage.matchId?.toString() !== matchId) return;

            setMessages(previous => {
                if (previous.some(item => item._id === newMessage._id)) {
                    return previous;
                }

                return [...previous, newMessage];
            });
        });

        return () => {
            active = false;
            socket.disconnect();
        };
    }, [matchId, token]);

    const sendMessage = async event => {
        event.preventDefault();

        if (!message.trim() || sending) return;

        setSending(true);
        setError('');

        try {
            const response = await fetch(`${API}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    matchId,
                    message: message.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Message failed');
            }

            setMessages(previous => {
                const saved = data.chatMessage;

                if (previous.some(item => item._id === saved._id)) {
                    return previous;
                }

                return [...previous, saved];
            });

            setMessage('');
        } catch (err) {
            setError(err.message);
        } finally {
            setSending(false);
        }
    };

    if (!matchId) {
        return <p>Select a match to use chat.</p>;
    }

    return (
        <section className="chat-panel">
            <h2>Live Match Chat</h2>

            <div className="chat-messages">
                {messages.length === 0 && (
                    <p>No messages yet. Start the conversation!</p>
                )}

                {messages.map(item => (
                    <div className="chat-message" key={item._id}>
                        <strong>{item.userName}</strong>
                        <p>{item.message}</p>
                        <small>
                            {new Date(item.createdAt).toLocaleTimeString()}
                        </small>
                    </div>
                ))}
            </div>

            {error && <p className="chat-error">{error}</p>}

            <form onSubmit={sendMessage} className="chat-form">
                <input
                    value={message}
                    onChange={event => setMessage(event.target.value)}
                    placeholder="Type your message..."
                    maxLength={500}
                />
                <button disabled={sending || !message.trim()}>
                    {sending ? 'Sending...' : 'Send'}
                </button>
            </form>

            <small>Maximum 500 characters per message.</small>
        </section>
    );
}