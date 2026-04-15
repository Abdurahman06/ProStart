const Groq = require('groq-sdk');
require('dotenv').config({ path: './.env' });

async function test() {
  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
  try {
    const chatCompletion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: 'Оцени сложность IT-задачи от 1 до 8. 1-2: Простая верстка. 3-4: API, React. 5-6: Системы, БД, Docker. 7-8: Архитектура микросервисов. Отвечай JSON: {"difficultyId": 1-8}' },
        { role: 'user', content: 'Title: Разработка системы микросервисов на Go и Kubernetes, Desc: Использование Stripe и Prometheus, Budget: 80000 RUB' }
      ],
      model: 'llama-3.1-8b-instant',
      response_format: { type: 'json_object' },
    });
    console.log('SUCCESS:', chatCompletion.choices[0].message.content);
  } catch (err) {
    console.error('FAILED:', err.message);
  }
}

test();
