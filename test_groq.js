
const Groq = require('groq-sdk');
require('dotenv').config({ path: './backend/.env' });

async function test() {
  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  try {
    const chatCompletion = await client.chat.completions.create({
      messages: [{ role: 'user', content: 'Say "hello world" as JSON like this: {"message": "hello world"}' }],
      model: 'llama3-8b-8192',
      response_format: { type: 'json_object' },
    });
    console.log('SUCCESS:', chatCompletion.choices[0].message.content);
  } catch (err) {
    console.error('FAILED:', err.message);
  }
}

test();
