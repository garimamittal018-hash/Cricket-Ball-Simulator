const Groq = require('groq-sdk');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const MODEL = 'openai/gpt-oss-20b';

async function generateCommentary(match, ball) {
    const prompt = `
You are a professional cricket commentator.

Generate one short and exciting cricket commentary
for this delivery.

Match:
${match.teamA} vs ${match.teamB}

Current score:
${match.runs}/${match.wickets}

Ball details:
Runs: ${ball.runs}
Wicket: ${ball.isWicket}
Extra type: ${ball.extraType || 'None'}
Legal delivery: ${ball.legalBall}

Rules:
- Keep commentary to 1 or 2 sentences.
- Do not invent player names.
- Describe only the supplied delivery.
- Make it natural and engaging.
`;

    const response = await groq.chat.completions.create({
        model: MODEL,
        messages: [
            {
                role: 'user',
                content: prompt
            }
        ],
        temperature: 0.7,
        max_tokens: 120
    });

    return response.choices[0].message.content.trim();
}

async function askMatchQuestion(match, question) {
    const history = (match.history || []).slice(-30);

    const matchContext = {
        teamA: match.teamA,
        teamB: match.teamB,
        runs: match.runs,
        wickets: match.wickets,
        overs: `${Math.floor((match.legalBalls || 0) / 6)}.${(match.legalBalls || 0) % 6}`,
        status: match.status,
        recentBalls: history.map(ball => ({
            runs: ball.runs,
            wicket: ball.isWicket,
            extra: ball.extraType,
            legal: ball.legalBall
        }))
    };

    const response = await groq.chat.completions.create({
        model: MODEL,
        messages: [
            {
                role: 'system',
                content: `You are a cricket match assistant.
Answer questions using ONLY the supplied match data.
If the data does not contain the answer, clearly say so.
Never invent scores, players or match events.
Keep answers short and clear.`
            },
            {
                role: 'user',
                content: `
Match data:
${JSON.stringify(matchContext)}

Question:
${question}
`
            }
        ],
        temperature: 0.3,
        max_tokens: 250
    });

    return response.choices[0].message.content.trim();
}

module.exports = {
    generateCommentary,
    askMatchQuestion
};