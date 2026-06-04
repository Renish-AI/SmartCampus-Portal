import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API endpoint for chatbot
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.json({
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

      res.json({ reply: response.text });
    } catch (err: any) {
      console.error("Gemini API Error:", err);
      res.json({
        error: err.message,
        reply: "Excuse me, I'm having trouble connecting to Gemini. I can still assist you with local query suggestions! Try asking about Curfew times, WiFi connection details, or the Library hour schedule."
      });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for any remaining SPA route
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
  process.exit(1);
});
