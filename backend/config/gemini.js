import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

const ai =
  apiKey && !apiKey.startsWith("your_")
    ? new GoogleGenAI({ apiKey })
    : null;

export default ai;
