require("dotenv").config();
const express = require("express");
const path = require("path");
const verses = require("./data/verses.json");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const allowedLanguages = ["english", "tamil", "hindi"];

function retrieveVerses(question, limit = 4) {
  const q = question.toLowerCase();
  const terms = q.match(/[\p{L}\p{N}]+/gu) || [];
  return verses.map(v => {
    const searchable = [
      ...(v.topics || []),
      v.english,
      v.tamil,
      v.hindi,
      v.explanation?.english,
      v.explanation?.tamil,
      v.explanation?.hindi
    ].join(" ").toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (term.length > 1 && searchable.includes(term)) score += 1;
    }
    return { ...v, score };
  }).filter(v => v.score > 0).sort((a,b) => b.score-a.score).slice(0, limit);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Gita Life Guide" });
});

app.post("/api/ask", async (req, res) => {
  const question = typeof req.body.question === "string" ? req.body.question.trim() : "";
  const language = allowedLanguages.includes(req.body.language) ? req.body.language : "english";

  if (!question) return res.status(400).json({ error: "Please enter your question." });
  if (question.length > 2000) return res.status(400).json({ error: "Please keep your question under 2,000 characters." });

  const matches = retrieveVerses(question);
  if (!matches.length) {
    return res.json({
      found: false,
      message: language === "tamil"
        ? "இந்தக் கேள்விக்குப் பொருத்தமான வசனம் மாதிரி தரவுத்தொகுப்பில் கிடைக்கவில்லை. வேறு சொற்களில் கேளுங்கள்."
        : language === "hindi"
        ? "इस प्रश्न से जुड़ा श्लोक शुरुआती डेटासेट में नहीं मिला। कृपया दूसरे शब्दों में पूछें।"
        : "I couldn't find a relevant verse in the small starter collection. Try rephrasing your question."
    });
  }

  const selected = matches[0];
  const apiKey = process.env.OPENAI_API_KEY;

  // Safe fallback: show source-backed sample explanation when no API key is configured.
  if (!apiKey) {
    return res.json({
      found: true,
      aiEnabled: false,
      answer: selected.explanation[language],
      verses: matches.map(v => ({
        chapter: v.chapter, verse: v.verse, sanskrit: v.sanskrit,
        meaning: v[language], explanation: v.explanation[language]
      })),
      note: "Prototype mode: add an OpenAI API key in your hosting environment to enable AI-generated responses. The current dataset is only a small sample."
    });
  }

  try {
    const prompt = `You are Gita Life Guide, a careful educational assistant. Answer in ${language}. Use ONLY the supplied Bhagavad Gita references as source material. Do not invent quotations, verse numbers, or claims. Clearly separate (1) what the supplied verse says in paraphrase and (2) your practical interpretation. If the verses do not adequately address the question, say so. Be compassionate and concise. Do not present yourself as a religious authority or replace professional help for medical, legal, financial, or safety matters.`;
    const context = matches.map(v =>
      `Bhagavad Gita ${v.chapter}.${v.verse}\nSanskrit: ${v.sanskrit}\nEnglish: ${v.english}\nTamil: ${v.tamil}\nHindi: ${v.hindi}\nExplanation EN: ${v.explanation.english}\nExplanation TA: ${v.explanation.tamil}\nExplanation HI: ${v.explanation.hindi}`
    ).join("\n\n");

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: prompt,
        input: `User question: ${question}\n\nVerified starter references:\n${context}`,
        max_output_tokens: 700
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("AI API error:", response.status, detail);
      return res.status(502).json({ error: "The AI service could not answer right now. Please check the API configuration and try again." });
    }

    const data = await response.json();
    const answerText = data.output_text || "I couldn't generate an answer. Please try again.";
    return res.json({
      found: true,
      aiEnabled: true,
      answer: answerText,
      verses: matches.map(v => ({
        chapter: v.chapter, verse: v.verse, sanskrit: v.sanskrit,
        meaning: v[language], explanation: v.explanation[language]
      }))
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Something went wrong while generating the answer." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Gita Life Guide running on port ${port}`));