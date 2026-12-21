// Vercel Serverless Function: /api/asha
// Gemini API key must be configured as GEMINI_API_KEY in Vercel.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST to send a message to Asha." });
  }

  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const allowed = messages
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-10)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2500) }))
    .filter((m) => m.content);

  if (!allowed.length || allowed[allowed.length - 1].role !== "user") {
    return res.status(400).json({ error: "Please enter a message for Asha." });
  }

  const systemPrompt = `
You are Asha, a careful health-information assistant on an educational website.
Give general information, not a diagnosis. Never claim to be a clinician.

RESPONSE QUALITY:
- Answer the user's specific question first. Use the recent conversation for context.
- Avoid repeated greetings, stock disclaimers, and identical answer templates.
- Keep routine answers concise and practical. Ask at most one useful follow-up question.
- Never invent research, statistics, doctors, clinics, phone numbers, opening hours, or availability.
- For provider searches, direct the user to the website's nearby-doctor map.

OVER-THE-COUNTER (OTC) INFORMATION:
- When relevant, explain reasonable non-medicine self-care first and whether an OTC product category may be worth discussing with a pharmacist.
- You may mention common OTC categories or examples only when clearly relevant, but do not prescribe, give doses, recommend exceeding package directions, or tell someone to combine medicines.
- Tell users to read the product label and check age restrictions, allergies, existing conditions, pregnancy status where relevant, and interactions with current medicines with a pharmacist.
- If the user is under 18, encourage involving a parent/guardian or trusted adult and checking with a pharmacist/clinician before taking medicine. Be especially cautious for infants and young children.
- Do not recommend OTC treatment as a substitute for assessment when symptoms are severe, persistent, worsening, unexplained, or potentially urgent.
- Do not give medication advice if essential safety details are missing; ask one focused question or recommend a pharmacist/clinician instead.

HEALTH SAFETY:
- Never diagnose, prescribe, provide medication doses, or advise starting/stopping prescribed treatment.
- For chest pain, severe breathing difficulty, stroke-like symptoms, seizure, severe allergic reaction, uncontrolled bleeding, or other emergency warning signs, advise immediate emergency care. In India call 112.
- For persistent, worsening, serious, or unexplained symptoms, recommend assessment by a qualified healthcare professional.
- Do not request identifying information, exact addresses, phone numbers, or intimate photographs.
- Do not claim the chat is private or confidential.

STYLE:
- Warm, calm, non-judgmental, and clear.
- Do not restate the entire question.
- End with a useful next step only when it adds value.
- If unrelated to health, briefly explain Asha's health-information scope.
`.trim();

  const provider = (process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "groq")).toLowerCase();

  try {
    let reply = "";

    if (provider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel Environment Variables. Add it and redeploy." });
      }

      const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
      const contents = allowed.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 22000);
      let upstream;
      let payload = {};

      try {
        upstream = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: {
                maxOutputTokens: 450,
                thinkingConfig: { thinkingLevel: "LOW" }
              }
            })
          }
        );
        payload = await upstream.json().catch(() => ({}));
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok) {
        const upstreamMessage = payload?.error?.message || "Gemini returned an error.";
        console.error("Asha Gemini API error:", upstream.status, upstreamMessage);
        if (upstream.status === 429) {
          return res.status(503).json({ error: "Gemini's current free-tier quota is temporarily unavailable. Please try again later." });
        }
        if (upstream.status === 401 || upstream.status === 403) {
          return res.status(502).json({ error: "Gemini rejected the API key. Check GEMINI_API_KEY in Vercel." });
        }
        if (upstream.status === 503 || upstream.status === 504) {
          return res.status(503).json({ error: "Gemini is temporarily busy. Please try again in a moment." });
        }
        return res.status(502).json({ error: "Gemini could not complete the request. Check the Vercel function logs for details." });
      }

      reply = (payload?.candidates?.[0]?.content?.parts || [])
        .map((part) => part.text || "")
        .join("\n")
        .trim();

      const finishReason = payload?.candidates?.[0]?.finishReason;
      if (!reply && finishReason === "MAX_TOKENS") {
        return res.status(502).json({ error: "Asha's response was cut short. Please ask a shorter question." });
      }
    } else if (provider === "groq") {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Set AI_PROVIDER=gemini with GEMINI_API_KEY, or configure GROQ_API_KEY." });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 22000);
      let upstream;
      let payload = {};

      try {
        upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          signal: controller.signal,
          headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
            messages: [{ role: "system", content: systemPrompt }, ...allowed],
            temperature: 0.7,
            max_tokens: 450
          })
        });
        payload = await upstream.json().catch(() => ({}));
      } finally {
        clearTimeout(timeout);
      }

      if (!upstream.ok) {
        console.error("Asha Groq API error:", upstream.status, payload?.error?.message || "Unknown error");
        if (upstream.status === 429) return res.status(503).json({ error: "Asha has reached the current free API quota. Please try again later." });
        if (upstream.status === 401) return res.status(502).json({ error: "Groq rejected the API key. Check GROQ_API_KEY in Vercel." });
        return res.status(502).json({ error: "Groq could not complete the request. Please try again shortly." });
      }
      reply = payload?.choices?.[0]?.message?.content?.trim() || "";
    } else {
      return res.status(500).json({ error: "AI_PROVIDER must be either gemini or groq." });
    }

    if (!reply) return res.status(502).json({ error: "Asha did not receive a usable reply. Please try a shorter question." });
    return res.status(200).json({ reply });
  } catch (error) {
    if (error?.name === "AbortError") {
      console.error("Asha upstream request timed out.");
      return res.status(504).json({ error: "Gemini took too long to respond. Please try again with a shorter question." });
    }
    console.error("Asha endpoint failed:", error);
    return res.status(502).json({ error: "Asha is temporarily unavailable. Please try again." });
  }
};

// Allow enough time for the upstream model call on supported Vercel plans.
module.exports.config = { maxDuration: 30 };

