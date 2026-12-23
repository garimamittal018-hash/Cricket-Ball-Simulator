const Groq = require('groq-sdk');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

async function moderateMessage(message) {
    try {
        if (!process.env.GROQ_API_KEY) {
            throw new Error('GROQ_API_KEY is missing in .env');
        }

        const completion = await groq.chat.completions.create({
            model: 'openai/gpt-oss-20b',
            messages: [
                {
                    role: 'system',
                    content: `You are a strict chat moderation system
                    for a cricket application.

                    Allow normal cricket discussions and friendly
                    conversations.

                    Block threats, hate speech, harassment,
                    severe abusive language and sexually explicit
                    content.

                    Return ONLY valid JSON:
                    {"allowed": true, "reason": "Safe message"}

                    For harmful messages:
                    {"allowed": false, "reason": "Short reason"}`
                },
                {
                    role: 'user',
                    content: message
                }
            ],
            temperature: 0,
            response_format: {
                type: 'json_object'
            }
        });

        const result = JSON.parse(
            completion.choices[0].message.content
        );

        return {
            allowed: result.allowed === true,
            reason: result.reason || 'Moderation completed.',
            aiModerated: true
        };

    } catch (error) {
        console.error('Groq moderation error:', error.message);

        return {
            allowed: false,
            reason: 'AI moderation unavailable. Please try again.',
            aiModerated: false
        };
    }
}

module.exports = { moderateMessage };