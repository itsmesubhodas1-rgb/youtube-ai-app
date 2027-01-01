import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Aspect ratio theke HD resolution ber korar function
function getDimensions(aspectRatio) {
  if (aspectRatio === "9:16") return { width: 720, height: 1280 }; // YouTube Shorts
  if (aspectRatio === "16:9") return { width: 1280, height: 720 }; // YouTube Video / Thumbnail
  return { width: 1024, height: 1024 }; // Square
}

// High-quality Pollinations AI Image endpoint
app.post("/api/image", (req, res) => {
  try {
    const { prompt, aspectRatio } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Image prompt deoa hoyni." });
    }

    const { width, height } = getDimensions(aspectRatio);
    const seed = Math.floor(Math.random() * 1000000);
    const encodedPrompt = encodeURIComponent(
      `${prompt}, ultra detailed, 4k, cinematic lighting, sharp focus, masterpiece`
    );

    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=flux&nologo=true&enhance=true&seed=${seed}`;

    res.json({ imageUrl, width, height });
  } catch (err) {
    console.error("Image error:", err);
    res.status(500).json({ error: "Image generate korte somossa hoyeche." });
  }
});

// Chat API endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ reply: "Kono prompt paoa jayni." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        reply:
          "Server thikbhabe cholche! AI text uttor pete Render-e GEMINI_API_KEY add korun.\n\nDeveloper: Subho Das | Dhuliyan, Murshidabad (742202)",
      });
    }

    // Current date & time (India / IST)
    const now = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "full",
      timeStyle: "short",
    });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [
              {
                text: `You are YouTube AI Assistant, a helpful AI created by Subho Das from Dhuliyan, Murshidabad, West Bengal, PIN 742202. Current date and time in India (IST) is: ${now}. Use this exact date and time whenever the user asks for today's date, day, or current time. Only mention your developer (Subho Das from Dhuliyan, Murshidabad, West Bengal, PIN 742202) when someone asks who made you, who your developer is, or where your developer lives.`,
              },
            ],
          },
          contents: [{ parts: [{ text: message }] }],
        }),
      }
    );

    const data = await response.json();
    if (data.error) {
      return res.json({
        reply: `API Error: ${data.error.message}`,
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "AI theke uttor paoa jayni. Ektu por abar try korun.";

    res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ reply: "Server error: " + err.message });
  }
});
// Express 5 safe catch-all route
app.use((req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
