# MiniAI with a free AI brain

```
MiniAI/
├── index.html                  the website (chat, voice, files, dictionary)
├── netlify.toml                tells Netlify where the function is
└── netlify/functions/chat.mjs  secure backend that talks to the AI
```

Everything here can run on free plans: GitHub (free), Netlify (free) and Groq (free AI key, no card needed).

## How it works
1. MiniAI answers instantly by itself when it can (time, maths, notes, greetings, dictionary, people, files).
2. For "explain…", "why…", "how does…", or anything it doesn't know, the page sends the question to `/.netlify/functions/chat`.
3. That function adds your secret key and asks the AI model, then returns the answer.
4. If the AI is not set up, is down, or you hit the free limit, MiniAI falls back to its built-in answers.

## Deploy (use GitHub, not drag-and-drop)
1. Create a free GitHub account and a new repository (e.g. `miniai`).
2. Upload everything inside this folder (index.html, netlify.toml and the netlify folder) to the repository root. Keep the folder structure. Commit.
3. On netlify.com: Add new project → Import an existing project → GitHub → pick the repository → leave the build command empty → Deploy.
4. Get a free key at console.groq.com (sign up, then API Keys → Create API Key). Copy it.
5. In Netlify: Site configuration → Environment variables → add `GROQ_API_KEY` = your key.
6. Deploys → Trigger deploy → Deploy site (variables only apply to new deploys).
7. Open your site and ask: "Explain gravity".

## Other free option: Google Gemini
Get a key at aistudio.google.com/apikey and add it as `GEMINI_API_KEY` instead (or as well; add `AI_PROVIDER` = `gemini` to choose it).
If the default model name has changed, set `MINIAI_MODEL` to a current Gemini model name.

## Optional settings
- `ALLOWED_ORIGIN` = `https://your-site.netlify.app` (stops other sites using your function)
- `MINIAI_MODEL` = a different model name for the provider you use
- `ANTHROPIC_API_KEY` also works if you ever want a paid Claude model

## Good to know
- Free tiers have limits (Groq: roughly 30 requests a minute and thousands a day). Going over gives an error, not a bill, and MiniAI uses its built-in answers meanwhile.
- Free plans can change, so check each site's current limits.
- Questions sent to the AI leave the browser. Files and notes are not sent.
- Debugging: Netlify → Logs → Functions → chat.
