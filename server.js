const express = require("express");
const path = require("path");
const dotenv = require("dotenv");
const cors = require("cors");
const fs = require("fs");
const nodemailer = require("nodemailer");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const DATA_FILE = path.join(__dirname, "data.json");

// JSON database initialization
function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch (error) {
    console.error("Error loading data:", error.message);
  }
  return { requests: [] };
}

function saveData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error saving data:", error.message);
  }
}

// Email transporter setup
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

if (!GEMINI_API_KEY) {
  console.warn("Warning: GEMINI_API_KEY is not set. Please add it to your .env file.");
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

function extractText(candidate) {
  if (!candidate) return "";
  if (candidate.content?.parts) {
    return candidate.content.parts.map((part) => part.text || "").join("");
  }
  if (Array.isArray(candidate.content)) {
    return candidate.content.map((item) => item.text || "").join("");
  }
  return "";
}

function parseDescriptionText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let summary = "";
  const themes = [];
  let difficulty = "";
  let reader = "";
  let stage = "summary";

  lines.forEach((line) => {
    const normalized = line.replace(/^[-*]\s*/, "");

    if (/^3 key themes/i.test(line)) {
      stage = "themes";
      return;
    }

    if (/^difficulty/i.test(line) || /difficulty level/i.test(line)) {
      stage = "difficulty";
      difficulty = normalized.replace(/^(difficulty( level)?:\s*)/i, "");
      return;
    }

    if (/^ideal reader/i.test(line) || /reader type/i.test(line)) {
      stage = "reader";
      reader = normalized.replace(/^(ideal reader( type)?:\s*)/i, "");
      return;
    }

    if (stage === "themes" && /^[-*]/.test(line)) {
      themes.push(normalized);
      return;
    }

    if (stage === "summary") {
      summary += (summary ? " " : "") + normalized;
    }

    if (stage === "difficulty" && !difficulty) {
      difficulty = normalized;
    }

    if (stage === "reader" && !reader) {
      reader = normalized;
    }
  });

  return {
    text,
    summary: summary || text,
    themes: themes.length ? themes : ["Student focus", "Accessible learning", "Practical examples"],
    difficulty: difficulty || "Intermediate",
    reader: reader || "Students looking for concise study resources",
  };
}

async function generateFromGemini(prompt) {
  if (!GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing in server configuration.");
  }

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      temperature: 0.6,
      candidateCount: 1,
      maxOutputTokens: 320,
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  const data = await response.json();
  const candidate = data?.candidates?.[0];
  const text = extractText(candidate);

  if (!text) {
    console.error("Gemini response error", data);
    throw new Error("Gemini did not return any text.");
  }

  return text;
}

async function sendEmailNotification(to, subject, html) {
  if (process.env.SEND_EMAIL_NOTIFICATIONS !== "true") {
    console.log("[EMAIL DISABLED] Would send:", { to, subject });
    return;
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("[EMAIL CONFIG MISSING] Skipping email to:", to);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });
    console.log("[EMAIL SENT]", subject, "→", to);
  } catch (error) {
    console.error("[EMAIL ERROR]", error.message);
  }
}

app.post("/api/generate-description", async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Book title is required." });
    }

    const prompt = `You are an assistant for a student book exchange platform.\nGenerate:\n- A short engaging summary (2-3 lines)\n- 3 key themes (bullet points)\n- Difficulty level (Beginner/Intermediate/Advanced)\n- Ideal reader type\n\nBook Title: ${title}`;
    const text = await generateFromGemini(prompt);
    const output = parseDescriptionText(text);
    return res.json({ success: true, output });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to generate description." });
  }
});

app.post("/api/generate-request-message", async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Book title is required." });
    }

    const prompt = `Write a polite and friendly message for a student requesting to borrow the book '${title}' from another student. Keep it short and respectful.`;
    const text = await generateFromGemini(prompt);
    return res.json({ success: true, text });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to generate request message." });
  }
});

app.post("/api/send-request", async (req, res) => {
  try {
    const { bookId, bookTitle, ownerName, ownerEmail, requesterName, requesterEmail, message } = req.body;

    if (!bookId || !requesterName || !requesterEmail || !message) {
      return res.status(400).json({ error: "Missing required fields." });
    }

    const requestId = require("crypto").randomUUID();
    const createdAt = Date.now();

    const data = loadData();
    data.requests.push({
      id: requestId,
      bookId,
      bookTitle,
      ownerName,
      ownerEmail,
      requesterName,
      requesterEmail,
      message,
      status: "pending",
      createdAt,
      readAt: null,
    });
    saveData(data);

    const emailHtml = `
      <h2>📚 New Book Request on BookSwap</h2>
      <p>Hi <strong>${ownerName}</strong>,</p>
      <p><strong>${requesterName}</strong> is interested in borrowing your copy of <strong>"${bookTitle}"</strong>.</p>
      <hr />
      <p><strong>Message from requester:</strong></p>
      <blockquote style="background: #f5f5f5; padding: 12px; border-left: 4px solid #5b9bff;">
        ${message.replace(/\n/g, "<br />")}
      </blockquote>
      <hr />
      <p><strong>Requester Contact:</strong></p>
      <p>Name: ${requesterName}<br />Email: <a href="mailto:${requesterEmail}">${requesterEmail}</a></p>
      <p style="margin-top: 20px; color: #666; font-size: 0.9em;">
        Reply directly to their email to confirm the exchange. Happy sharing!
      </p>
    `;

    await sendEmailNotification(
      ownerEmail,
      `📚 Book Request: "${bookTitle}"`,
      emailHtml
    );

    return res.json({ success: true, requestId });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to send request." });
  }
});

app.get("/api/requests/:userEmail", (req, res) => {
  try {
    const { userEmail } = req.params;
    if (!userEmail) {
      return res.status(400).json({ error: "User email is required." });
    }

    const data = loadData();
    const requests = data.requests
      .filter((req) => req.ownerEmail === userEmail)
      .sort((a, b) => b.createdAt - a.createdAt);

    return res.json({ success: true, requests });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to fetch requests." });
  }
});

app.post("/api/requests/:requestId/read", (req, res) => {
  try {
    const { requestId } = req.params;
    if (!requestId) {
      return res.status(400).json({ error: "Request ID is required." });
    }

    const data = loadData();
    const request = data.requests.find((r) => r.id === requestId);
    if (request) {
      request.readAt = Date.now();
      saveData(data);
    }

    return res.json({ success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message || "Failed to mark request as read." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`BookSwap server running on http://localhost:${PORT}`);
});
