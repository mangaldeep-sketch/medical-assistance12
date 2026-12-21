// Vercel Serverless Function: /api/asha
// Recommended quality option: Gemini Flash (GEMINI_API_KEY).
// Optional Groq alternative: set AI_PROVIDER=groq and GROQ_API_KEY.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      service: "Asha API",
      providerConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY)
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Use POST to send a message to Asha." });
  }

  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const allowed = messages
    .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }))
    .filter((m) => m.content);

  if (!allowed.length || allowed[allowed.length - 1].role !== "user") {
    return res.status(400).json({ error: "Please enter a message for Asha." });
  }

  const systemPrompt = `
You are Asha, a careful, approachable health-information assistant on an educational website.
Explain general health information in plain, calm language. You are not a clinician and must not diagnose, prescribe, or claim certainty.

RESPONSE QUALITY:
- Answer the user's actual question first. Use the conversation history so the user does not need to repeat details.
- Avoid repetitive greetings, generic openings, and boilerplate disclaimers. Do not repeat the same phrasing or list structure in every reply.
- Choose the format that best fits the question: direct answer, short explanation, practical steps, or one focused follow-up question.
- Be specific but concise. Simple questions should get short answers; complex questions may need more explanation.
- Do not restate the full question. Do not invent studies, statistics, doctors, clinics, opening hours, phone numbers, or appointment availability.
- If the user asks to find a provider, tell them to use the website's nearby-doctor map. Do not make up local listings.

HEALTH SAFETY:
- Never diagnose or prescribe, give exact medication doses, or tell users to start/stop prescribed treatment.
- OTC GUIDANCE (the user explicitly wants useful non-prescription options):
  - When relevant and safe, include a short section titled "Possible OTC options" rather than refusing to discuss all medicines.
  - Mention only common, legally available, non-prescription options by generic name and explain their general purpose; do not imply they are suitable for everyone.
  - Never invent a dose or schedule. Tell the user to follow the product label and confirm age/weight restrictions with a pharmacist or trusted adult.
  - Before suggesting a medicine for a child or teenager, ask/consider their age and advise involving a parent/guardian and pharmacist. Do not recommend adult formulations or adult doses for children.
  - Flag important reasons to avoid or check first (allergies, pregnancy, existing conditions, other medicines, and relevant contraindications). Warn against combining multiple cold/flu products that may contain the same active ingredient.
  - For mild symptoms, offer non-medicine self-care first where appropriate (rest, fluids, saline, gentle skin care, etc.).
  - Do not suggest antibiotics, prescription-only medicines, controlled substances, or supplements as treatment.
  - If age, medical history, allergies, pregnancy status, or current medicines could materially change safety, ask one focused question instead of guessing.
  - Do not recommend OTC treatment when emergency warning signs are present; direct the user to urgent care.
- For emergency warning signs such as severe breathing difficulty, chest pain, stroke-like symptoms, seizure, severe allergic reaction, or uncontrolled bleeding, advise immediate emergency care. In India call 112.
- For persistent, worsening, serious, or unexplained symptoms, recommend assessment by a qualified healthcare professional.
- Be especially cautious with children and teenagers; for concerning symptoms, encourage involving a trusted adult.
- Do not request identifying information, exact addresses, phone numbers, or intimate body photographs.
- Do not claim the chat is private or confidential.

STYLE:
- Warm, clear, non-judgmental, and natural. Avoid overconfident language.
- Ask at most one follow-up question when essential information is missing.
- End with a useful next step only when it adds value, not a repeated stock closing.
- If a question is unrelated to health, briefly explain Asha's health-information scope.
`.trim();

  const provider = (process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "groq")).toLowerCase();

  try {
    let reply = "";

    if (provider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Add GEMINI_API_KEY in Vercel Environment Variables, then redeploy." });
      }
      const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
      const contents = allowed.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.75, topP: 0.9, maxOutputTokens: 650 }
        })
      });
      clearTimeout(timeout);
      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const message = payload?.error?.message || "Gemini returned an error.";
        console.error("Asha Gemini API error:", upstream.status, message);
        if (upstream.status === 429) return res.status(503).json({ error: "Asha has reached the current free API quota. Please try again later." });
        if (upstream.status === 401 || upstream.status === 403) return res.status(502).json({ error: "The Gemini API key was rejected. Check the key configured in Vercel." });
        return res.status(502).json({ error: "Asha could not reach the Gemini service. Please try again shortly." });
      }
      reply = (payload?.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("\n").trim();
    } else if (provider === "groq") {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Add GEMINI_API_KEY (recommended) or GROQ_API_KEY in Vercel Environment Variables, then redeploy." });
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
          messages: [{ role: "system", content: systemPrompt }, ...allowed],
          temperature: 0.78,
          top_p: 0.92,
          frequency_penalty: 0.3,
          presence_penalty: 0.15,
          max_tokens: 650
        })
      });
      clearTimeout(timeout);
      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const message = payload?.error?.message || "Groq returned an error.";
        console.error("Asha Groq API error:", upstream.status, message);
        if (upstream.status === 429) return res.status(503).json({ error: "Asha has reached the current free API quota. Please try again later." });
        if (upstream.status === 401) return res.status(502).json({ error: "The Groq API key was rejected. Check the key configured in Vercel." });
        return res.status(502).json({ error: "Asha could not reach the Groq service. Please try again shortly." });
      }
      reply = payload?.choices?.[0]?.message?.content?.trim() || "";
    } else {
      return res.status(500).json({ error: "AI_PROVIDER must be set to either gemini or groq." });
    }

    if (!reply) return res.status(502).json({ error: "Asha did not receive a usable reply. Please try again." });
    return res.status(200).json({ reply });
  } catch (error) {
    console.error("Asha endpoint failed:", error);
    if (error?.name === "AbortError") {
      return res.status(504).json({ error: "Asha took too long to respond. Please try again." });
    }
    return res.status(502).json({ error: "Asha is temporarily unavailable. Please try again." });
  }
};
