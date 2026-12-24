const Groq = require('groq-sdk');

// Created on first use, so .env is already loaded
let groq;

async function askLLM(model, system, user, extra = {}) {
    if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY, timeout: 6000, maxRetries: 0 });
    const response = await groq.chat.completions.create({
        model,
        messages: [
            { role: 'system', content: system },
            { role: 'user', content: user }
        ],
        temperature: 0.4,
        reasoning_effort: 'low',
        max_completion_tokens: 500,
        ...extra
    });
    return (response.choices[0].message.content || '').trim();
}

module.exports = { askLLM };