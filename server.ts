import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client if API key is provided
let aiClient: GoogleGenAI | null = null;
const API_KEY = process.env.GEMINI_API_KEY;

if (API_KEY && API_KEY !== "MY_GEMINI_API_KEY") {
  try {
    aiClient = new GoogleGenAI({
      apiKey: API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Client initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini Client:", err);
  }
} else {
  console.log("Gemini API key is not set or is using placeholder. AI smart features will run in fallback simulation mode.");
}

// Ensure error response helper
const handleServerException = (res: express.Response, err: any, message: string) => {
  console.error(message, err);
  res.status(500).json({ error: true, message, details: String(err) });
};

// Endpoints
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", aiEnabled: !!aiClient });
});

// Category autodetect/classification endpoint
app.post("/api/classify", async (req, res) => {
  const { notes, categories } = req.body;
  if (!notes) {
    return res.json({ categoryName: null, confidence: 0 });
  }

  // Fallback map if AI client is missing
  if (!aiClient) {
    const term = notes.toLowerCase();
    let matchedCategory = null;
    
    const lowerCategories = (categories || []).map((c: any) => c.name.toLowerCase());
    
    if (term.includes("burger") || term.includes("pizza") || term.includes("dinner") || term.includes("lunch") || term.includes("cafe") || term.includes("restaurant") || term.includes("coffee") || term.includes("food") || term.includes("grocery") || term.includes("groceries")) {
      matchedCategory = "Food & Dining";
    } else if (term.includes("taxi") || term.includes("uber") || term.includes("fuel") || term.includes("gas") || term.includes("bus") || term.includes("metro") || term.includes("train") || term.includes("subway") || term.includes("flight") || term.includes("ride")) {
      matchedCategory = "Transportation";
    } else if (term.includes("rent") || term.includes("apartment") || term.includes("mortgage") || term.includes("room")) {
      matchedCategory = "Housing & Rent";
    } else if (term.includes("electricity") || term.includes("water") || term.includes("internet") || term.includes("wifi") || term.includes("bill") || term.includes("power")) {
      matchedCategory = "Utilities";
    } else if (term.includes("movie") || term.includes("netflix") || term.includes("concert") || term.includes("game") || term.includes("ticket") || term.includes("beer") || term.includes("bar")) {
      matchedCategory = "Entertainment & Leisure";
    } else if (term.includes("amazon") || term.includes("shoes") || term.includes("shirt") || term.includes("jeans") || term.includes("mall") || term.includes("target") || term.includes("nike") || term.includes("gift")) {
      matchedCategory = "Shopping";
    } else if (term.includes("hospital") || term.includes("medicine") || term.includes("doctor") || term.includes("dentist") || term.includes("clinic") || term.includes("pharmacy")) {
      matchedCategory = "Healthcare";
    } else if (term.includes("course") || term.includes("book") || term.includes("school") || term.includes("college") || term.includes("tuition") || term.includes("class")) {
      matchedCategory = "Education";
    } else if (term.includes("salary") || term.includes("salary payment") || term.includes("paycheck") || term.includes("wages") || term.includes("payroll")) {
      matchedCategory = "Salary/Wages";
    } else if (term.includes("dividend") || term.includes("stock") || term.includes("interest") || term.includes("crypto") || term.includes("profit")) {
      matchedCategory = "Investments";
    } else if (term.includes("upwork") || term.includes("freelance") || term.includes("side job") || term.includes("fiverr")) {
      matchedCategory = "Freelance/Side Hustles";
    }

    if (matchedCategory && categories && categories.length > 0) {
      // make sure it actually exists or find best case-insensitive match
      const actualCat = categories.find((c: any) => c.name.toLowerCase() === matchedCategory!.toLowerCase() || c.name.toLowerCase().includes(matchedCategory!.toLowerCase()));
      if (actualCat) {
        return res.json({ categoryName: actualCat.name, confidence: 0.85, isAI: false });
      }
    }
    
    return res.json({ categoryName: matchedCategory || "Others", confidence: 0.5, isAI: false });
  }

  try {
    const prompt = `Classify this transaction description: "${notes}". 
Choose the single most suitable category from this available list of categories: ${JSON.stringify(categories.map((c: any) => c.name))}.
Only choose from the provided list. Return the category name and a confidence score from 0.0 to 1.0 in JSON format.`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categoryName: {
              type: Type.STRING,
              description: "The matching category name from the available category array. MUST strictly match one listed, including space and casing."
            },
            confidence: {
              type: Type.NUMBER,
              description: "The model confidence score from 0 to 1"
            }
          },
          required: ["categoryName", "confidence"]
        }
      }
    });

    const bodyText = response.text || "{}";
    const data = JSON.parse(bodyText);
    res.json({ categoryName: data.categoryName, confidence: data.confidence, isAI: true });
  } catch (err) {
    handleServerException(res, err, "Error detecting category with Gemini");
  }
});

// Dynamic AI Financial Insights generation
app.post("/api/insights/generate", async (req, res) => {
  const { transactions, categories, balance, totalIncome, totalExpenses, customQuestion } = req.body;

  if (!aiClient) {
    // Elegant system fallbacks with actionable smart tips!
    const insights = [
      {
        status: totalExpenses > totalIncome ? "critical" : totalExpenses > totalIncome * 0.8 ? "warning" : "good",
        title: "Budget & Saving Directives",
        message: totalExpenses > totalIncome 
          ? "Your expenses exceed your total income for this period. To keep your cash flow positive, consider cutting back on non-essential categories immediately."
          : totalExpenses > totalIncome * 0.8
            ? "Your monthly savings rate is healthy, but buffer margins are slender (under 20%). Retaining a larger savings cushion will improve long-term flexibility."
            : "Strong cash retention! You are keeping a substantial portion of your income. Consider automating a portion of this into productive investments.",
        tip: totalExpenses > totalIncome 
          ? "Target any non-essential leisure, dining, or shopping custom category and commit to a 20% spending ceiling next week!"
          : "Review utility bills or subscriptions that might be running quietly in the background and eliminate unused ones."
      }
    ];

    if (customQuestion) {
      insights.push({
        status: "good",
        title: "AI Advisor Response",
        message: `Placeholder response to custom advisor inquiry: "${customQuestion}". Connect your own Google Gemini API Key under Settings > Secrets to unlock personalized live cashbook feedback.`,
        tip: "Initialize a standard GEMINI_API_KEY inside your .env to run direct reasoning tasks on the model."
      });
    }

    return res.json({ insights, source: "simulation" });
  }

  try {
    // Let's summarize and sanitize transaction details for the prompt to save tokens and avoid leakage
    const transSummary = transactions.map((t: any) => ({
      date: t.date,
      amount: t.amount,
      category: t.category,
      type: t.type,
      notes: t.notes || ""
    }));

    const systemPrompt = `You are an elite, highly professional personal financial advisor & budget logic analyzer. 
Analyze the user's personal cashbook state and transactions. Maintain a supportive, practical, highly actionable, realistic tone. Give human, humble tips without developer jargon or AI system logs.
Return an array of actionable insight objects in JSON.`;

    const userPrompt = `Cashbook Statistics:
- Current Balance: ${balance}
- Total Income: ${totalIncome}
- Total Expenses: ${totalExpenses}
- Transaction Records: ${JSON.stringify(transSummary)}
- Custom categories: ${JSON.stringify(categories.map((c: any) => c.name))}
${customQuestion ? `\nThe user asked this custom question to you, their AI Advisor: "${customQuestion}". Please address this inquiry directly in one of the insight panels you return.` : ""}

Generate 1 to 3 distinct helpful insights analyzing their spending pattern, categories distributing, possible risks, and structural saving adjustments.`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              status: {
                type: Type.STRING,
                enum: ["good", "warning", "critical"],
                description: "Vibe / alert level of this specific budget trend insight"
              },
              title: {
                type: Type.STRING,
                description: "Sub-category header, e.g., 'Dining Outreach alert', 'Tax Cushion assessment'"
              },
              message: {
                type: Type.STRING,
                description: "The core analytical sentence describing why they got this report"
              },
              tip: {
                type: Type.STRING,
                description: "A super brief, concrete, actionable, human micro-task the user can do today to improve"
              }
            },
            required: ["status", "title", "message", "tip"]
          }
        }
      }
    });

    const responseData = JSON.parse(response.text || "[]");
    res.json({ insights: responseData, source: "gemini" });
  } catch (err) {
    handleServerException(res, err, "Error generating AI insights from Gemini");
  }
});

// Configure Vite integration for dev server or static hosting
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Serve index.html for all requests in development so Vite handles standard routing
    app.get("*", async (req, res, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Cashbook Server running on port ${PORT}`);
  });
}

startServer();
