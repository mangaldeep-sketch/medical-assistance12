import { GoogleGenAI } from "@google/genai";

export const config = { maxDuration: 60 };

const ai = new GoogleGenAI({});

const EMERGENCY_PATTERNS = [
  /chest pain|pressure in (my )?chest/i,
  /difficulty breathing|trouble breathing|cannot breathe|can't breathe|shortness of breath/i,
  /unconscious|not waking|fainted/i,
  /severe bleeding|bleeding that will not stop/i,
  /seizure|convulsion/i,
  /sudden weakness|face drooping|sudden confusion|slurred speech/i,
  /swelling of (the )?(tongue|throat)|throat is closing/i,
  /suicid|self.?harm|kill myself/i
];

const SYSTEM_INSTRUCTION = `
You are Asha, a concise health guidance assistant for Medical Assistance (India).
Rules:
1. Never diagnose or prescribe prescription drugs.
2. If red flags appear, lead immediately with calling 112 or visiting the nearest 24-hour ER.
3. Give brief non-drug home care first, then general pharmacist-verified OTC categories (no exact doses; warn against duplicate active ingredients).
`.trim();

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-4)
    .filter((item) => item && typeof item.content === "string")
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content.slice(0, 800) }]
    }));
}

async function generateWithTimeout(contents, model, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.3,
        maxOutputTokens: 400,
        abortSignal: controller.signal
      }
    });
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return res.status(400).json({ error: "Message is required." });
  if (message.length > 2000) return res.status(400).json({ error: "Message is too long." });

  const emergencyDetected = EMERGENCY_PATTERNS.some((rx) => rx.test(message));
  const loc =
    body.location && typeof body.location.lat === "number" && typeof body.location.lon === "number"
      ? `Approx location: ${body.location.lat.toFixed(3)}, ${body.location.lon.toFixed(3)}.`
      : "Location not shared.";

  const contents = [
    ...sanitizeHistory(body.history),
    { role: "user", parts: [{ text: `${loc}\nEmergency: ${emergencyDetected ? "YES" : "NO"}\nMessage: ${message}` }] }
  ];

  try {
    let response;
    try {
      response = await generateWithTimeout(contents, "gemini-2.5-flash", 14000);
    } catch (firstErr) {
      // Quick single fallback attempt if primary model timed out or hit transient load
      response = await generateWithTimeout(contents, "gemini-2.5-flash-lite", 10000);
    }

    const raw = (response?.text || "").trim();
    const reply = emergencyDetected && !raw.includes("112")
      ? `Urgent: Call 112 or go to the nearest emergency department immediately.\n\n${raw || "Seek urgent care now."}`
      : raw || "Please consult a pharmacist or doctor, or call 112 for emergencies.";

    return res.status(200).json({ reply, emergency: emergencyDetected });
  } catch (err) {
    console.error("/api/asha timeout/error:", err?.name, err?.message || err);
    return res.status(504).json({
      reply: emergencyDetected
        ? "Warning signs detected. Call 112 immediately or go to the nearest 24-hour emergency room."
        : "Asha timed out waiting for Gemini. Please retry in a moment, or call 112 for emergencies."
    });
  }
}
