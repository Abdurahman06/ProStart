require('dotenv').config();
const Groq = require('groq-sdk');

console.log('GROQ_API_KEY starts with:', process.env.GROQ_API_KEY?.slice(0, 10));

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.chat.completions.create({
  model: 'llama3-8b-8192',
  max_tokens: 64,
  messages: [{ role: 'user', content: 'Say hello in JSON: {"message": "hello"}' }],
  response_format: { type: 'json_object' },
}).then(r => {
  console.log('Success:', r.choices[0].message.content);
}).catch(err => {
  console.error('Error:', err.message || err);
});
