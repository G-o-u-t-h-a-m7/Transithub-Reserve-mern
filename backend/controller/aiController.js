import ai from "../config/gemini.js";
import logger from "../utils/logger.js";
import { sanitizeText } from "../utils/sanitizeText.js";

export const askGemini = async (req, res, next) => {
  try {
    const { question } = req.body || {};

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question",
      });
    }

    const client = req.app.get("ai") || ai;
    if (!client) {
      return res.status(503).json({
        success: false,
        message:
          "Gemini AI is not configured. Set GEMINI_API_KEY in backend/.env.",
      });
    }

    const sanitizedQuestion = sanitizeText(question);
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const response = await client.models.generateContent({
      model,
      contents: `You are an assistant for the TransitHub Bus Reservation System. Answer clearly and concisely.\n\nQuestion: ${sanitizedQuestion}`,
    });

    const answer = sanitizeText(response.text || "");
    logger.info("AI question answered", { userId: req.user?._id?.toString() });

    return res.status(200).json({
      success: true,
      answer,
    });
  } catch (error) {
    logger.error("Gemini error", { error: error.message });
    return next(error);
  }
};
