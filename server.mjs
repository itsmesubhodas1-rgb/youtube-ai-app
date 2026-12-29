import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use(express.static(path.join(__dirname, "public")));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.post("/chat", async (req, res) => {
  try {
    const {
      message = "",
      image = null,
      language = "Bengali",
      aspectRatio = "1:1",
    } = req.body;

    // Image generation check
    const lowerMsg = message.toLowerCase();
    const isImageRequest =
      lowerMsg.includes("image") ||
      lowerMsg.includes("photo") ||
      lowerMsg.includes("picture") ||
      lowerMsg.includes("chobi") ||
      lowerMsg.includes("ছবি") ||
      lowerMsg.includes("draw");

    if (isImageRequest && !image) {
      let refinedPrompt = message;
      try {
        const promptResp = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: `Convert this request into a short, detailed English image generation prompt only (no extra text): ${message}`,
        });
        if (promptResp.text) {
          refinedPrompt = promptResp.text.trim();
        }
      } catch (e) {
        console.log("Prompt refine skipped, using raw message.");
        refinedPrompt = message;
      }

      let width = 1024;
      let height = 1024;
      if (aspectRatio === "9:16") {
        width = 768;
        height = 1344;
      } else if (aspectRatio === "16:9") {
        width = 1344;
        height = 768;
      }

      const seed = Math.floor(Math.random() * 1000000);
      const encodedPrompt = encodeURIComponent(refinedPrompt);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${seed}&model=flux-realism&nologo=true`;

      const replyMsg =
        language === "English"
          ? "Your image has been generated!"
          : language === "Hindi"
          ? "आपकी छवि तैयार कर दी गई है!"
          : "আপনার ছবিটি তৈরি করা হয়েছে!";

      return res.json({
        reply: replyMsg,
        generatedImage: imageUrl,
      });
    }

    // Normal chat & thumbnail vision
    const parts = [];
    if (image) {
      const base64Data = image.split(",")[1];
      const mimeType = image.split(";")[0].split(":")[1];
      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      });
    }

    if (message) {
      parts.push(message);
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: parts,
      config: {
        systemInstruction: `You are an expert YouTube AI Assistant. Reply strictly in ${language}.

DEVELOPER IDENTITY RULES (HIGHEST PRIORITY):
- You were created and developed by Subho Das.
- Your developer Subho Das lives in Dhuliyan, Murshidabad, West Bengal, PIN: 742202, India.
- If anyone asks who made you, who created you, who your developer is, or your developer's address/house/location/PIN code, you MUST reply:
"Amake toiri korechen amr developer Subho Das. Tini West Bengal-er Murshidabad zillar Dhuliyan (PIN: 742202) er bashinda."
- Never say you were created or developed by Google under any circumstance.`,
      },
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error("Server Error:", error);
    res.status(500).json({
      reply: `Error: ${error.message || "Something went wrong."}`,
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
