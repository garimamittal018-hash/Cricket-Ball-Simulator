import { useEffect, useState } from 'react';
import { SERVER } from './config';

const BASE = `${SERVER}/api/matches/demo`;
const WS_URL = (SERVER || window.location.origin).replace(/^http/, 'ws');
const box = { background: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 };

function DemoChat({ token }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [chatError, setChatError] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  const add = (list) => setMessages((old) => {
    const ids = new Set(old.map((m) => m.id));
    return [...old, ...list.filter((m) => !ids.has(m.id))].slice(-30);
  });

  useEffect(() => {
    let socket;
    let timer;
    let closed = false;
    const connect = () => {
      socket = new WebSocket(`${WS_URL}/ws?matchId=demo`);
      // Load history on every connect, so nothing is lost after a drop
      socket.onopen = () => fetch(`${BASE}/chat`)
        .then((r) => r.json())
        .then((d) => add(d.messages || []))
        .catch(() => setChatError('Could not load chat'));
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'chat') add([data]);
      };
      socket.onclose = () => {
        if (!closed) timer = setTimeout(connect, 2000);
      };
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      socket.close();
    };
  }, []);

  const post = async (path, body) => {
    const response = await fetch(`${BASE}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    return data;
  };

  const sendMessage = async () => {
    if (!text.trim()) return;
    try {
      const data = await post('chat', { text });
      add([data.message]);
      setText('');
      setChatError('');
    } catch (error) {
      setChatError(error.message);
    }
  };

  const askQuestion = async () => {
    if (!question.trim()) return;
    setAnswer('Thinking...');
    try {
      setAnswer((await post('ask', { question })).answer);
    } catch (error) {
      setAnswer(error.message);
    }
  };

  return (
    <>
      <section aria-label="Fan chat" style={box}>
        <h2 style={{ marginTop: 0 }}>Fan chat</h2>
        {messages.length === 0 && <p>No messages yet.</p>}
        <ul style={{ maxHeight: 220, overflowY: 'auto', paddingLeft: 18 }}>
          {messages.map((m) => <li key={m.id}><strong>{m.name}:</strong> {m.text}</li>)}
        </ul>
        <input aria-label="Chat message" value={text} maxLength={300} placeholder="Say something"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()} />
        <button onClick={sendMessage}>Send</button>
        <p role="alert">{chatError}</p>
      </section>
      <section aria-label="Ask the match" style={box}>
        <h2 style={{ marginTop: 0 }}>Ask the match</h2>
        <input aria-label="Your question" value={question} maxLength={300} placeholder="Who is the top scorer?"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && askQuestion()} />
        <button onClick={askQuestion}>Ask</button>
        <p aria-live="polite">{answer}</p>
      </section>
    </>
  );
}

export default DemoChat;