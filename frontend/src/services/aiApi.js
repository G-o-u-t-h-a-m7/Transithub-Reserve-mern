import api from "@/services/api";

export const askAI = async (question) => {
  const response = await api.post(
    "/api/ai/ask",
    { question },
    { timeout: 30000 }
  );
  return response.data;
};
