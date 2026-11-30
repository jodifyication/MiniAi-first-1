// Netlify Function: MiniAI -> an AI model. API keys stay on the server (Netlify environment variables).
// Free option (default): Groq. Also supports Google Gemini (free tier) and Anthropic (paid).
// Provider is picked automatically from whichever key you set: GROQ_API_KEY, GEMINI_API_KEY or ANTHROPIC_API_KEY.

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });

const env = (k) => Netlify.env.get(k);

async function callGroq(key, system, messages) {
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: env("MINIAI_MODEL") || "llama-3.3-70b-versatile",
      max_tokens: 500,
      temperature: 0.5,
      messages: [{ role: "system", content: system }, ...messages],
    }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  return d.choices?.[0]?.message?.content?.trim() || "";
}

async function callGemini(key, system, messages) {
  const model = env("MINIAI_MODEL") || "gemini-3.5-flash";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 500, temperature: 0.5 },
    }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  return (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
}

async function callAnthropic(key, system, messages) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: env("MINIAI_MODEL") || "claude-haiku-5-5", max_tokens: 500, system, messages }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  return (d.content || []).filter((b) => b.type === "text").map((b) => b.text).join("").trim();
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const providers = [
    ["groq", env("GROQ_API_KEY"), callGroq],
    ["gemini", env("GEMINI_API_KEY"), callGemini],
    ["anthropic", env("ANTHROPIC_API_KEY"), callAnthropic],
  ].filter((p) => p[1]);
  const wanted = (env("AI_PROVIDER") || "").toLowerCase();
  const [, key, call] = providers.find((p) => p[0] === wanted) || providers[0] || [];
  if (!key) return json({ error: "No API key set (add GROQ_API_KEY in Netlify)" }, 500);

  // Optional: only accept requests from your own site, e.g. https://my-miniai.netlify.app
  const allowed = env("ALLOWED_ORIGIN");
  const origin = req.headers.get("origin");
  if (allowed && origin && origin !== allowed) return json({ error: "Forbidden" }, 403);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  // Keep the last 10 turns, cap each message, and make sure we start with a user message.
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-10)
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? "").slice(0, 2000),
    }))
    .filter((m) => m.content.trim());
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length) return json({ error: "No message" }, 400);

  const name = String(body.name || "").replace(/[^\p{L}\p{N} .'-]/gu, "").slice(0, 40);
  const system =
    "You are MiniAI, a friendly, clear assistant inside a small website. " +
    "Explain things simply, in plain text with no markdown, usually under 120 words. " +
    "Say so honestly if you are not sure. Do not claim to have real-time data." +
    (name ? ` The user's name is ${name}.` : "");

  try {
    const reply = await call(key, system, messages);
    if (reply === null) return json({ error: "AI service error or free limit reached" }, 502);
    return json({ reply: reply || "I couldn’t come up with an answer to that." });
  } catch {
    return json({ error: "AI service unreachable" }, 502);
  }
};
