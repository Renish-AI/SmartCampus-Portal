import { GoogleGenAI } from "@google/genai";

export default async function handler(req: any, res: any) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, history } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(200).json({
        error: "GEMINI_API_KEY is not configured.",
        reply: "Hello! I am CampusBot, your SmartCampus AI Assistant. I'm currently running in local fallback mode because the GEMINI_API_KEY is not configured yet. However, I am still ready to assist you! Try typing questions like 'When does the library close?' or 'What is the WiFi password?'"
      });
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Map chat messages to GenAI contents structure if history is available
    const chatContents = history && history.length > 0 
      ? [
          ...history.map((h: any) => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }]
          })),
          { role: 'user', parts: [{ text: message }] }
        ]
      : [{ role: 'user', parts: [{ text: message }] }];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: chatContents,
      config: {
        systemInstruction: "You are CampusBot, a highly advanced, ultra-friendly, and polite AI Campus Assistant for the SmartCampus Portal. Provide constructive, direct, and concise answers suitable for college students and visitors. You are an expert on campus logistics, library book regulations, dorm policies, Wi-Fi password guides ('SmartCampus_Secure'), computer labs, exam schedules, and cafeteria operations. Keep answers clean, conversational, and highly structured with bullet points where necessary.",
        temperature: 0.7,
      }
    });

    return res.status(200).json({ reply: response.text });
  } catch (err: any) {
    console.error("Gemini API Error:", err);
    return res.status(500).json({
      error: err.message,
      reply: "Excuse me, I'm having trouble connecting to Gemini. I can still assist you with local query suggestions! Try asking about Curfew times, WiFi connection details, or the Library hour schedule."
    });
  }
}
