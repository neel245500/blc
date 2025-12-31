import { GoogleGenAI, Type } from "@google/genai";
import { Job, Report, GeminiInsight } from "../types";

// Initialize Gemini (Client-side for this architecture)
// Vite env variable must be prefixed with VITE_
const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined; 
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({ apiKey });
}

export const analyzeJobProgress = async (job: Job, reports: Report[]): Promise<GeminiInsight | null> => {
  if (!ai) return null;

  try {
    const prompt = `Analyze job progress for ${job.title}`;
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            efficiencyScore: { type: Type.NUMBER }
          },
          required: ["analysis", "recommendations", "efficiencyScore"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) return null;

    return JSON.parse(jsonText) as GeminiInsight;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return {
      analysis: "Unable to generate AI analysis at this time.",
      recommendations: ["Check manual logs."],
      efficiencyScore: 0
    };
  }
};
