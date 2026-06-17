"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateQuestion = generateQuestion;
exports.evaluateAnswer = evaluateAnswer;
exports.generateReport = generateReport;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL = process.env.OLLAMA_MODEL || 'llama3';
async function generate(prompt) {
    console.log('\n============================= [OLLAMA REQUEST START] =============================');
    console.log(`[Model]: ${MODEL}`);
    console.log(`[Prompt]:\n${prompt}`);
    console.log('============================= [OLLAMA REQUEST END] =============================\n');
    const res = await fetch(`${OLLAMA_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: MODEL, prompt, stream: false }),
    });
    const data = await res.json();
    console.log('\n============================= [OLLAMA RESPONSE START] =============================');
    console.log(`[Response]:\n${data.response}`);
    console.log('============================= [OLLAMA RESPONSE END] =============================\n');
    return data.response;
}
function cleanAndParseJSON(text, fallback = {}) {
    // Strip potential markdown code blocks first
    let cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    // Extract content between first '{' and last '}'
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
        cleaned = cleaned.substring(start, end + 1);
    }
    else {
        return fallback;
    }
    // Attempt standard parse first
    try {
        return JSON.parse(cleaned);
    }
    catch (err) {
        console.warn('Failed to parse JSON directly, attempting cleanup:', err);
    }
    // Try common repairs (e.g. missing commas between array elements/object keys)
    let repaired = cleaned;
    // Remove trailing commas before } or ]
    repaired = repaired.replace(/,\s*([}\]])/g, '$1');
    // Fix single quotes to double quotes for key-value boundaries (basic attempt)
    repaired = repaired.replace(/([{,]\s*)'([^']+)'(\s*:)/g, '$1"$2"$3');
    repaired = repaired.replace(/(:\s*)'([^']*)'/g, '$1"$2"');
    // Fix missing commas between array elements/properties separated by newlines
    repaired = repaired.replace(/"\s*\n\s*"/g, '",\n"');
    repaired = repaired.replace(/(\d+)\s*\n\s*"/g, '$1,\n"');
    try {
        return JSON.parse(repaired);
    }
    catch (err) {
        console.error('Failed to parse repaired JSON:', err);
    }
    // Fallback to manual regex parsing to build the object from whatever fields exist
    const result = { ...fallback };
    try {
        // Match score / overallScore
        const scoreMatch = cleaned.match(/"score"\s*:\s*(\d+)/i) || cleaned.match(/"overallScore"\s*:\s*(\d+)/i);
        if (scoreMatch) {
            const val = parseInt(scoreMatch[1], 10);
            if (result.score !== undefined)
                result.score = val;
            if (result.overallScore !== undefined)
                result.overallScore = val;
        }
        // Match shortFeedback
        const feedbackMatch = cleaned.match(/"shortFeedback"\s*:\s*"([^"]+)"/i);
        if (feedbackMatch && result.shortFeedback !== undefined) {
            result.shortFeedback = feedbackMatch[1];
        }
        // Match hiringReadiness
        const readinessMatch = cleaned.match(/"hiringReadiness"\s*:\s*"([^"]+)"/i);
        if (readinessMatch && result.hiringReadiness !== undefined) {
            result.hiringReadiness = readinessMatch[1];
        }
        // Match array fields (strengths, weaknesses, recommendations)
        const arrayFields = ['strengths', 'weaknesses', 'recommendations'];
        for (const field of arrayFields) {
            if (result[field] !== undefined) {
                const arrayRegex = new RegExp(`"${field}"\\s*:\\s*\\[([^\\]]*)\\]`, 'i');
                const arrayMatch = cleaned.match(arrayRegex);
                if (arrayMatch) {
                    const arrayContent = arrayMatch[1];
                    const items = [];
                    const itemRegex = /"([^"]+)"/g;
                    let match;
                    while ((match = itemRegex.exec(arrayContent)) !== null) {
                        items.push(match[1]);
                    }
                    result[field] = items;
                }
            }
        }
        // Match question field (for generateQuestion)
        const questionMatch = cleaned.match(/"question"\s*:\s*"([^"]+)"/i);
        if (questionMatch && result.question !== undefined) {
            result.question = questionMatch[1];
        }
    }
    catch (fallbackErr) {
        console.error('Manual regex parsing fallback failed too:', fallbackErr);
    }
    return result;
}
async function generateQuestion(category, difficulty, context) {
    const prompt = `You are a professional technical interviewer.
Generate ONE relevant interview question for the specified category and difficulty level.

[GUIDELINES]
1. The question should target the category: "${category}".
2. The difficulty level should be: "${difficulty}".
3. Review the previous context to ensure you DO NOT repeat any questions that have already been asked or are too similar.
4. The question should be clear, concise, and appropriate for the difficulty level.

[PREVIOUS CONTEXT]
${context || 'No previous questions asked yet. Start with a foundational question.'}

[EXPECTED OUTPUT FORMAT]
Return ONLY a valid JSON object. No explanation, no markdown blocks outside the JSON.
{
  "question": "..."
}`;
    const response = await generate(prompt);
    const parsed = cleanAndParseJSON(response, { question: 'Tell me about yourself.' });
    return parsed.question || 'Tell me about yourself.';
}
async function evaluateAnswer(question, answer) {
    const prompt = `You are a professional, fair, and objective technical interviewer.
Evaluate the candidate's answer to the question realistically and objectively.

[CRITICAL INSTRUCTIONS]
1. Score the answer strictly and realistically on a scale from 1 to 10 (integers only) based on its technical accuracy:
   - 9-10: Excellent. Perfect or near-perfect answer, mentions key terms, and shows deep domain expertise.
   - 7-8: Good. Technically correct and covers all main points with only very minor details omitted.
   - 5-6: Average. Touches on the correct concepts but is superficial, incomplete, or slightly confused.
   - 3-4: Poor. Lacks understanding, contains significant technical errors, or mostly misses the point.
   - 1-2: Irrelevant/Wrong. Completely incorrect, empty, or unrelated answer.
2. Be objective: Do NOT inflate scores out of politeness or to be encouraging. If the candidate gives a shallow or wrong answer, grade them strictly according to the rubric (1-5).
3. Do NOT penalize the candidate for being concise, as long as their short answer is technically complete and accurate.
4. "strengths" must be a JSON array of strings listing what they did well. If there are none, return an empty array.
5. "weaknesses" must be a JSON array of strings listing actual gaps, errors, or missing details in their answer.
6. "shortFeedback" must be a concise explanation of the score.

[INPUT DATA]
Question: "${question}"
Candidate's Answer: "${answer}"

[EXPECTED OUTPUT FORMAT]
Return ONLY a valid JSON object matching this schema. No explanation or wrapping text.
{
  "score": 5,
  "shortFeedback": "Candidate failed to explain X and only mentioned Y.",
  "strengths": [],
  "weaknesses": ["Missed the concept of X", "Answer was too brief to demonstrate understanding"]
}`;
    const response = await generate(prompt);
    return cleanAndParseJSON(response, { score: 7, shortFeedback: 'Answer analyzed.', strengths: [], weaknesses: [] });
}
async function generateReport(context) {
    const prompt = `You are a senior technical recruiter summarizing an interview.
Analyze the complete Q&A transcript and scores realistically and objectively.

[CRITICAL INSTRUCTIONS]
1. Calculate the overall score on a scale from 1 to 10 (integer only) based strictly on the candidate's answers and their individual scores. Do not inflate this final score.
2. "strengths" must be a JSON array of strings listing actual technical strengths shown.
3. "weaknesses" must be a JSON array of strings listing technical knowledge gaps or weak answers.
4. "recommendations" must be a JSON array of strings containing actionable advice or suggestions for improvement. Do NOT return objects inside the array; it must be plain strings.
5. "hiringReadiness" must be one of: "Strong Hire", "Hire", "No Hire", "Strong No Hire". Be realistic: a candidate with an average score below 6 should generally be "No Hire" or "Strong No Hire".

[TRANSCRIPT CONTEXT]
${context}

[EXPECTED OUTPUT FORMAT]
Return ONLY a valid JSON object matching this schema. No other text.
{
  "overallScore": 5,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "recommendations": ["..."],
  "hiringReadiness": "No Hire"
}`;
    const response = await generate(prompt);
    return cleanAndParseJSON(response, { overallScore: 7, strengths: [], weaknesses: [], recommendations: [], hiringReadiness: 'Pending' });
}
//# sourceMappingURL=ai.service.js.map