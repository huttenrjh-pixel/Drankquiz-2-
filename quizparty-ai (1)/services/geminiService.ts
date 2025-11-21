
import { GoogleGenAI, Type } from "@google/genai";
import { Question, QuestionType } from "../types";

// Helper to generate UUIDs if library not available, simple random string
const generateId = () => Math.random().toString(36).substring(2, 15);

export const generateQuizWithAI = async (topic: string): Promise<Question[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Maak een leuke, interactieve party-quiz over: "${topic}". 
    Genereer 5 vragen. 
    Mix types: 
    1. "MULTIPLE_CHOICE" (Kennisvragen)
    2. "OPEN_TASK" (Fysieke opdrachten)
    3. "RANDOM_PLAYER" (Een vraag waarbij het lot bepaalt wie er moet drinken, tekst is iets als "Wie is de pineut?", geen opties nodig).
    
    Wijs een aantal 'slokken' (sips) toe aan elke vraag gebaseerd op moeilijkheid of chaos (1, 3, 5, of 10).
    Taal: Nederlands.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ["MULTIPLE_CHOICE", "OPEN_TASK", "RANDOM_PLAYER"] },
                text: { type: Type.STRING },
                sips: { type: Type.INTEGER, enum: [1, 3, 5, 10] },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      isCorrect: { type: Type.BOOLEAN }
                    },
                    required: ["text", "isCorrect"]
                  }
                }
              },
              required: ["type", "text", "sips"]
            }
          }
        }
      }
    }
  });

  const data = JSON.parse(response.text || '{"questions": []}');
  
  // Transform to internal type
  const colors = ['bg-red-500', 'bg-blue-500', 'bg-yellow-500', 'bg-green-500'];

  return data.questions.map((q: any) => {
    let options = undefined;
    if (q.type === 'MULTIPLE_CHOICE' && q.options) {
      options = q.options.map((opt: any, idx: number) => ({
        id: generateId(),
        text: opt.text,
        isCorrect: opt.isCorrect,
        color: colors[idx % 4]
      }));
    }

    return {
      id: generateId(),
      type: q.type as QuestionType,
      text: q.text,
      timeLimit: q.type === 'RANDOM_PLAYER' ? 8 : (q.type === 'OPEN_TASK' ? 45 : 20),
      sips: q.sips || 1,
      options: options
    };
  });
};
