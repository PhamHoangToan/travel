import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const generatePlan = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ message: 'Prompt is required' });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'Bạn là một trợ lý du lịch thông minh. Trả lời bằng tiếng Việt, trình bày lịch trình du lịch một cách đẹp, rõ ràng và chi tiết.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 1500
    });

    const plan = completion.choices[0].message.content;
    res.json({ success: true, plan });
  } catch (err) {
    console.error('OpenAI error:', err);
    res.status(500).json({ success: false, message: 'AI xử lý lỗi', error: err.message });
  }
};
