import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { Collection, MongoClient, MongoServerError, ObjectId } from "mongodb";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { CivicIssue, User } from "../client/src/types";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || "civicpulse";
const mongoClient = new MongoClient(MONGODB_URI);
let issueCollection: Collection<CivicIssue>;
interface StoredUser extends User {
  passwordHash?: string;
}
let userCollection: Collection<StoredUser>;

function derivePasswordHash(password: string, salt: string, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await derivePasswordHash(password, salt, 64)).toString("hex");
  return `${salt}:${hash}`;
}

async function verifyPassword(password: string, storedHash?: string) {
  if (!storedHash) return false;
  const [salt, hash] = storedHash.split(":");
  if (!salt || !hash || !/^[\da-f]{128}$/i.test(hash)) return false;

  const expected = Buffer.from(hash, "hex");
  const actual = await derivePasswordHash(password, salt, 64);
  return timingSafeEqual(expected, actual);
}

function publicUser({ passwordHash: _passwordHash, ...user }: StoredUser): User {
  return user;
}

// Initialize Google GenAI securely on the server
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: Neither GEMINI_API_KEY nor VITE_GEMINI_API_KEY is defined in the environment. AI capabilities will run in elegant fallback mode.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

app.use(express.json({ limit: "10mb" }));

// Rich Indian Cities Civic Seed Data
const seedIssues: CivicIssue[] = [
  {
    id: "seed-1",
    title: "Crater-sized Pothole on Western Express Highway",
    description: "Extremely dangerous crater-sized pothole near Bandra Flyover on WEH. Multiple bikers have narrowly slipped during the sudden monsoon showers yesterday.",
    category: "Road Infrastructure",
    severity: "Critical",
    department: "BMC (Roads Department)",
    status: "In Progress",
    address: "Western Express Highway, near Bandra Flyover, Mumbai, Maharashtra 400050",
    lat: 19.0544,
    lng: 72.8402,
    reporterName: "Rohan Deshmukh",
    reporterEmail: "rohan.d@gmail.com",
    votes: 42,
    comments: [
      { author: "Amit Mehta", text: "BMC needs to fix this ASAP, it is right at the curve of the bridge!", date: new Date(Date.now() - 86400000).toISOString() },
      { author: "Navi (AI Mascot)", text: "Analyzed report: Highly critical location on a major expressway. Escalate SLA prioritised.", date: new Date().toISOString() }
    ],
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    slaTime: "T+18h Left",
    karmaPoints: 150,
    ward: "Ward H-West",
    image: "https://images.unsplash.com/photo-1599740831146-80a827db0d42?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "seed-2",
    title: "Blocked Stormwater Drain Causing Knee-Deep Waterlogging",
    description: "The main drain in HSR Layout Sector 3 is completely choked with plastic garbage and construction rubble. Water has accumulated on the street and is entering houses.",
    category: "Sewage & Water",
    severity: "Critical",
    department: "BBMP (Stormwater Management)",
    status: "Reported",
    address: "HSR Layout, Sector 3, near BDA Complex, Bengaluru, Karnataka 560102",
    lat: 12.9116,
    lng: 77.6389,
    reporterName: "Priya Sridhar",
    reporterEmail: "priya.s@outlook.com",
    votes: 87,
    comments: [
      { author: "Santhosh K.", text: "Every year we suffer this in Sector 3. Glad CivicPulse is publicising this.", date: new Date(Date.now() - 36000000).toISOString() }
    ],
    createdAt: new Date(Date.now() - 72000000).toISOString(),
    slaTime: "T+6h Left",
    karmaPoints: 200,
    ward: "Ward 174 (HSR Layout)",
    image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "seed-3",
    title: "Three Streetlights Non-Functional for Over 2 Weeks",
    description: "Entire dark stretch behind Kamala Nehru Ridge. It feels extremely unsafe for women and children returning from tuition classes in the evening.",
    category: "Electricity",
    severity: "Medium",
    department: "Delhi Power Grid",
    status: "Resolved",
    address: "Civil Lines, Kamala Nehru Ridge Road, Delhi 110054",
    lat: 28.6750,
    lng: 77.2185,
    reporterName: "Arun Sharma",
    reporterEmail: "arun.sharma@yahoo.com",
    votes: 19,
    comments: [
      { author: "Meera Sen", text: "Update: The maintenance crew arrived today morning and replaced the bulbs! Awesome work!", date: new Date().toISOString() }
    ],
    createdAt: new Date(Date.now() - 345600000).toISOString(),
    slaTime: "Resolved",
    karmaPoints: 80,
    ward: "Civil Lines Ward 12",
    image: "https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "seed-4",
    title: "Garbage Dump Yard Overflowing onto Main Road",
    description: "Massive pile of solid waste dumped right next to the school gate. Stray dogs and cows are scattering it across the road, creating an absolute bio-hazard.",
    category: "Garbage & Waste",
    severity: "Critical",
    department: "PMC (Solid Waste Management)",
    status: "Reported",
    address: "Kothrud, near Millennium School, Pune, Maharashtra 411038",
    lat: 18.5074,
    lng: 73.8077,
    reporterName: "Dr. Vinay Patil",
    reporterEmail: "vinay.p@gmail.com",
    votes: 65,
    comments: [],
    createdAt: new Date(Date.now() - 43200000).toISOString(),
    slaTime: "T+29h Left",
    karmaPoints: 120,
    ward: "Ward 12 (Kothrud)",
    image: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=800"
  }
];

// ==========================================
// API ROUTES
// ==========================================

function createIssueActivity(type: "reported" | "status" | "comment" | "vote", title: string, detail: string, actor: string) {
  return { id: `activity-${new ObjectId().toHexString()}`, type, title, detail, actor, createdAt: new Date().toISOString() };
}

async function listIssues() {
  return issueCollection.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
}

app.get("/api/issues", async (_req, res, next) => {
  try {
    const issues = await listIssues();
    res.json({ success: true, count: issues.length, data: issues });
  } catch (error) {
    next(error);
  }
});

app.post("/api/issues", async (req, res, next) => {
  try {
    const {
      title, description, category, severity, department, address, lat, lng,
      reporterName, reporterEmail, ward, state, city, image, voice
    } = req.body;
    const categories: CivicIssue["category"][] = [
      "Road Infrastructure", "Sewage & Water", "Electricity", "Garbage & Waste",
      "Traffic & Transit", "Health & Sanitation"
    ];

    if (typeof title !== "string" || !title.trim() || typeof description !== "string" || !description.trim() || !categories.includes(category)) {
      return res.status(400).json({ success: false, message: "A title, description, and valid category are required." });
    }

    const createdAt = new Date().toISOString();
    const newIssue: CivicIssue = {
      id: new ObjectId().toHexString(),
      title: title.trim(),
      description: description.trim(),
      category,
      severity: severity === "Critical" || severity === "Low" ? severity : "Medium",
      department: typeof department === "string" && department.trim() ? department.trim() : "General Municipal Services",
      status: "Reported",
      address: typeof address === "string" && address.trim() ? address.trim() : "Specified Location, India",
      lat: typeof lat === "number" ? lat : 19.076,
      lng: typeof lng === "number" ? lng : 72.8777,
      reporterName: typeof reporterName === "string" ? reporterName : "Anonymous Civic Hero",
      reporterEmail: typeof reporterEmail === "string" ? reporterEmail : "",
      votes: 1,
      comments: [],
      activity: [createIssueActivity("reported", "Report submitted", "CivicPulse received this report and started the SLA clock.", reporterName || "Anonymous Civic Hero")],
      createdAt,
      slaTime: "T+24h Left",
      karmaPoints: severity === "Critical" ? 150 : severity === "Low" ? 50 : 100,
      ward: typeof ward === "string" ? ward : "General Ward",
      state: typeof state === "string" ? state : "Karnataka",
      city: typeof city === "string" ? city : "Bengaluru",
      image: typeof image === "string" ? image : null,
      voice: typeof voice === "string" ? voice : null
    };

    await issueCollection.insertOne(newIssue);
    res.status(201).json({ success: true, data: newIssue });
  } catch (error) {
    next(error);
  }
});

app.post("/api/issues/:id/vote", async (req, res, next) => {
  try {
    const { id } = req.params;
    const issue = await issueCollection.findOne({ id });
    if (!issue) return res.status(404).json({ success: false, message: "Issue not found." });

    const activity = createIssueActivity("vote", "Community support added", `${issue.votes + 1} people now support this report.`, "CivicPulse community");
    const result = await issueCollection.updateOne(
      { id },
      { $inc: { votes: 1, karmaPoints: 10 }, $push: { activity } }
    );
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Issue not found." });

    const updated = await issueCollection.findOne({ id }, { projection: { _id: 0 } });
    if (!updated) return res.status(404).json({ success: false, message: "Issue not found." });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

app.post("/api/issues/:id/comment", async (req, res, next) => {
  try {
    const { id } = req.params;
    const author = typeof req.body.author === "string" ? req.body.author.trim() : "";
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!author || !text) return res.status(400).json({ success: false, message: "Author and comment text are required." });

    const issue = await issueCollection.findOne({ id });
    if (!issue) return res.status(404).json({ success: false, message: "Issue not found." });
    const comment = { author, text, date: new Date().toISOString(), authorRole: "user" as const };
    const activity = createIssueActivity("comment", "Community update posted", text, author);
    await issueCollection.updateOne({ id }, { $push: { comments: comment, activity } });
    const updated = await issueCollection.findOne({ id }, { projection: { _id: 0 } });
    if (!updated) return res.status(404).json({ success: false, message: "Issue not found." });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

app.post("/api/issues/:id/status", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;
    const validStatuses: CivicIssue["status"][] = ["Reported", "In Progress", "Resolved"];
    if (!validStatuses.includes(status)) return res.status(400).json({ success: false, message: "A valid issue status is required." });

    const issue = await issueCollection.findOne({ id });
    if (!issue) return res.status(404).json({ success: false, message: "Issue not found." });

    const statusChangedAt = new Date().toISOString();
    const activity = createIssueActivity("status", `Status changed to ${status}`, typeof remarks === "string" && remarks.trim() ? remarks.trim() : "Municipal operations updated the report workflow.", "Municipal Administrator");
    const update = {
      $set: {
        status,
        ...(status === "Resolved" ? { slaTime: "Resolved" } : {})
      },
      $push: {
        activity,
        ...(typeof remarks === "string" && remarks.trim()
          ? { comments: { author: "Municipal Administrator", text: remarks.trim(), date: statusChangedAt, authorRole: "admin" as const } }
          : {})
      },
      ...(status === "Resolved" && issue.status !== "Resolved" ? { $inc: { karmaPoints: 100 } } : {})
    };
    await issueCollection.updateOne({ id }, update);
    const updated = await issueCollection.findOne({ id }, { projection: { _id: 0 } });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

app.get("/api/users", async (_req, res, next) => {
  try {
    const users = (await userCollection.find({}, { projection: { _id: 0 } }).sort({ karmaPoints: -1 }).toArray())
      .map(publicUser);
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/signup", async (req, res, next) => {
  try {
    const { name, email, password, state, city, ward } = req.body;
    if (
      typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
      typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254 ||
      typeof password !== "string" || password.length < 8 || password.length > 128 ||
      typeof state !== "string" || !state.trim() ||
      typeof city !== "string" || !city.trim() ||
      typeof ward !== "string" || !ward.trim()
    ) {
      return res.status(400).json({ success: false, message: "Enter a valid name, email, password (8-128 characters), state, city, and ward." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await userCollection.findOne({ email: normalizedEmail });
    if (existing) {
      const message = existing.passwordHash
        ? "An account with this email already exists. Please log in."
        : "This profile predates password login. Contact an administrator to activate it.";
      return res.status(409).json({ success: false, message });
    }

    const user: StoredUser = {
      uid: new ObjectId().toHexString(),
      role: "user",
      name: name.trim(),
      email: normalizedEmail,
      state: state.trim(),
      city: city.trim(),
      ward: ward.trim(),
      karmaPoints: 100,
      streak: 1,
      reportedCount: 0,
      passwordHash: await hashPassword(password)
    };
    await userCollection.insertOne(user);
    res.status(201).json({ success: true, data: publicUser(user) });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with this email already exists. Please log in." });
    }
    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email.trim() || email.trim().length > 254 || typeof password !== "string" || !password || password.length > 128) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const user = await userCollection.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }

    res.json({ success: true, data: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/users/:uid", async (req, res, next) => {
  try {
    const metrics: Partial<Pick<User, "karmaPoints" | "streak" | "reportedCount">> = {};
    for (const key of ["karmaPoints", "streak", "reportedCount"] as const) {
      const value = req.body[key];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0) metrics[key] = value;
    }
    if (!Object.keys(metrics).length) return res.status(400).json({ success: false, message: "Valid user metrics are required." });

    const result = await userCollection.updateOne({ uid: req.params.uid }, { $set: metrics });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "User not found." });
    const user = await userCollection.findOne({ uid: req.params.uid }, { projection: { _id: 0 } });
    res.json({ success: true, data: user ? publicUser(user) : null });
  } catch (error) {
    next(error);
  }
});

// Helper functions for elegant fallback when Gemini API has high demand or is unavailable
function getHeuristicAnalysis(description: string) {
  const desc = (description || "").toLowerCase();
  
  let category = "Road Infrastructure";
  let department = "Local Municipal PWD (Roads)";
  let severity = "Medium";
  let commentFromNavi = "Hey! Navi here. I've filed this complaint with the roads division. Let's make our streets smooth and safe! 🛣️";

  if (desc.includes("drain") || desc.includes("sewage") || desc.includes("waterlogging") || desc.includes("flood") || desc.includes("leak") || desc.includes("pipe") || desc.includes("overflow") || desc.includes("choked")) {
    category = "Sewage & Water";
    department = "Local Municipal Water & Sewage Board";
    severity = "Critical";
    commentFromNavi = "Oh dear, water issue detected! Navi is dispatching this to the Sewage & Water board. Let's clear the blockage before the next downpour! 💧";
  } else if (desc.includes("light") || desc.includes("electricity") || desc.includes("power") || desc.includes("wire") || desc.includes("pole") || desc.includes("dark")) {
    category = "Electricity";
    department = "State Electricity Distribution Corp";
    severity = "Medium";
    commentFromNavi = "Lighting up our streets keeps everyone safe! Navi has logged this with the Electricity department. Let's bring back the light! 💡";
  } else if (desc.includes("garbage") || desc.includes("trash") || desc.includes("waste") || desc.includes("dump") || desc.includes("litter") || desc.includes("rubbish") || desc.includes("smell") || desc.includes("stray") || desc.includes("debris") || desc.includes("plastic")) {
    category = "Garbage & Waste";
    department = "Municipal Solid Waste Management Dept";
    severity = "Critical";
    commentFromNavi = "Swachh Bharat is our pride! Navi has logged this waste dump with the sanitation department. Let's reclaim our clean space! 🌿";
  } else if (desc.includes("traffic") || desc.includes("signal") || desc.includes("park") || desc.includes("car") || desc.includes("roadblock") || desc.includes("encroach")) {
    category = "Traffic & Transit";
    department = "City Traffic Police & Transit Authority";
    severity = "Medium";
    commentFromNavi = "No more traffic bottlenecks! Navi has dispatched this to the transit department to help keep our lanes moving smoothly. 🚦";
  } else if (desc.includes("mosquito") || desc.includes("sewer") || desc.includes("malaria") || desc.includes("fever") || desc.includes("dengue") || desc.includes("cleanliness")) {
    category = "Health & Sanitation";
    department = "Municipal Public Health & Sanitation Wing";
    severity = "Critical";
    commentFromNavi = "Health first! Navi is escalating this to the Public Health wing to prevent breeding and sanitize the zone. Stay safe! 🏥";
  }

  // Detect severity
  if (desc.includes("hazard") || desc.includes("accident") || desc.includes("danger") || desc.includes("critical") || desc.includes("urgent") || desc.includes("emergency") || desc.includes("injury") || desc.includes("slipping") || desc.includes("blocked")) {
    severity = "Critical";
  }

  return {
    title: description ? (description.substring(0, 45).trim() + (description.length > 45 ? "..." : "")) : "Civic Complaint Logged",
    category,
    severity,
    department,
    description: description || "Civic complaint reported via CivicPulse app.",
    estimatedSLA: severity === "Critical" ? "T+12h Left" : "T+24h Left",
    commentFromNavi
  };
}

function getMascotHeuristicResponse(prompt: string, userName: string, ward: string) {
  const msg = (prompt || "").toLowerCase();
  if (msg.includes("karma") || msg.includes("point") || msg.includes("score")) {
    return `Namaste ${userName}! Civic karma represents your dedication! Every report, upvote, and resolved issue boosts your score. Keep climbing the Swachh leaderboard! 🏆`;
  }
  if (msg.includes("report") || msg.includes("file") || msg.includes("issue") || msg.includes("complaint")) {
    return `To file a report, click the "Report New Issue" button, attach a live snapshot, enter details, and I will auto-enforce the municipal SLA countdown! 📋`;
  }
  if (msg.includes("hello") || msg.includes("hi") || msg.includes("namaste") || msg.includes("hey") || msg.includes("who are you")) {
    return `Namaste ${userName}! I am Navi, your friendly Swachh AI civic guardian. I'm here to keep our neighborhood safe and clean! How can I help you today? 🌸`;
  }
  if (msg.includes("resolved") || msg.includes("fixed") || msg.includes("closed")) {
    return `Satyamev Jayate! When an issue gets successfully resolved, citizens get public praise and a massive boost of karma points! 🎉`;
  }
  return `I'm always ready to help you file reports and track issues in your ward! Together we can make a huge difference in ${ward || "our city"}. 🌱`;
}

// Gemini AI Proxy endpoint for Issue Analysis
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { description, image, voice } = req.body;
    const ai = getGeminiClient();

    let analysisPrompt = `Analyze this civic complaint reported by an Indian citizen.
      Categorize the report into one of these standard Indian civic departments:
      - Road Infrastructure (e.g. Potholes, broken footpaths)
      - Sewage & Water (e.g. waterlogging, broken pipes, open drains)
      - Electricity (e.g. non-functional street lights, dangling wires)
      - Garbage & Waste (e.g. open garbage dumping, dead animal)
      - Traffic & Transit (e.g. broken signals, illegal parking)
      - Health & Sanitation (e.g. mosquito breeding, open sewers)

      Return a strict JSON format matching this schema:
      {
        "title": "A highly punchy, professional title summarizing the issue",
        "category": "Road Infrastructure" | "Sewage & Water" | "Electricity" | "Garbage & Waste" | "Traffic & Transit" | "Health & Sanitation",
        "severity": "Critical" | "Medium" | "Low",
        "department": "The name of the typical local municipal body responsible, e.g. BBMP (Roads), BMC, Delhi Jal Board",
        "description": "An refined, clean version of the citizen's complaint to make it actionable for municipal officials.",
        "estimatedSLA": "SLA countdown, e.g. T+24h Left",
        "commentFromNavi": "A warm, encouraging sentence from Navi the AI Civic Mascot motivating the citizen."
      }
    `;

    let response;

    if (image && image.includes("base64,")) {
      // Image multimodality analysis
      const parts = image.split("base64,");
      const mimeType = parts[0].split(":")[1].split(";")[0];
      const base64Data = parts[1];

      response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          {
            text: `${analysisPrompt}\nCitizen Description provided: "${description || 'No textual description provided. Use visual cues.'}"`
          }
        ],
        config: {
          responseMimeType: "application/json",
        }
      });
    } else {
      // Text or Voice analysis
      response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `${analysisPrompt}\nCitizen Description/Transcript: "${description}"`,
        config: {
          responseMimeType: "application/json",
        }
      });
    }

    const aiText = response.text || "{}";
    const resultObj = JSON.parse(aiText);
    res.json({ success: true, analysis: resultObj });
  } catch (error: any) {
    console.log("Gemini API status check: active/high-demand - utilizing local swachh engine fallback mode.");
    // Dynamic fallbacks when API is rate-limited, key is missing, or experiencing 503 high-demand
    const heuristicAnalysis = getHeuristicAnalysis(req.body.description);
    res.json({
      success: true,
      analysis: heuristicAnalysis
    });
  }
});

// AI trust and safety layer for report previews. It always returns a useful
// local result when Gemini is unavailable, so the report flow remains usable.
app.post("/api/gemini/insights", async (req, res) => {
  const { description = "", analysis = {}, state = "", city = "", lat, lng } = req.body;
  const text = String(description).toLowerCase();
  const criticalTerms = ["fire", "accident", "danger", "injury", "wire", "flood", "waterlogging", "gas", "emergency"];
  const safetyRisk = criticalTerms.some(term => text.includes(term));
  const issues = await listIssues();
  const similar = issues.filter((issue: any) => {
    if (issue.status === "Resolved") return false;
    const sameLocation = city && (issue.city === city || String(issue.address || "").toLowerCase().includes(String(city).toLowerCase()));
    const sameCategory = analysis.category && issue.category === analysis.category;
    const nearCoordinates = typeof lat === "number" && typeof lng === "number" && Math.abs(Number(issue.lat) - lat) < 0.03 && Math.abs(Number(issue.lng) - lng) < 0.03;
    return sameLocation && (sameCategory || nearCoordinates);
  }).slice(0, 3).map((issue: any) => ({ id: issue.id, title: issue.title, status: issue.status, address: issue.address, votes: issue.votes }));

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Review this civic issue analysis and return JSON with confidence (0-100), explanation, urgency (low|medium|high), safetyWarning, and recommendedCitizenAction. Description: ${description}. Category: ${analysis.category}. Severity: ${analysis.severity}.`,
      config: { responseMimeType: "application/json" }
    });
    const result = JSON.parse(response.text || "{}");
    return res.json({ success: true, insights: { ...result, similarIssues: similar }, source: "gemini" });
  } catch {
    return res.json({
      success: true,
      source: "fallback",
      insights: {
        confidence: analysis.category ? 88 : 64,
        explanation: `Matched ${analysis.category || "civic issue"} signals in the description and available evidence.`,
        urgency: safetyRisk || analysis.severity === "Critical" ? "high" : analysis.severity === "Low" ? "low" : "medium",
        safetyWarning: safetyRisk ? "This report may involve an immediate safety risk. Keep a safe distance and contact local emergency services if anyone is in danger." : "",
        recommendedCitizenAction: similar.length ? "Review the similar report before creating a duplicate." : "Add a clear location and evidence so the department can act quickly.",
        similarIssues: similar
      }
    });
  }
});

app.post("/api/gemini/ward-briefing", async (req, res) => {
  const { issues = [] } = req.body;
  const list = Array.isArray(issues) ? issues : [];
  const active = list.filter((issue: any) => issue.status !== "Resolved");
  const critical = active.filter((issue: any) => issue.severity === "Critical");
  const categoryCounts = active.reduce((counts: Record<string, number>, issue: any) => {
    counts[issue.category] = (counts[issue.category] || 0) + 1;
    return counts;
  }, {});
  const topCategory = Object.entries(categoryCounts).sort(([, a], [, b]) => Number(b) - Number(a))[0]?.[0] || "civic maintenance";

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Create a concise municipal operations briefing in JSON with headline, summary, priorityAction, and riskLevel. Active issues: ${active.length}. Critical: ${critical.length}. Leading category: ${topCategory}.`,
      config: { responseMimeType: "application/json" }
    });
    return res.json({ success: true, briefing: JSON.parse(response.text || "{}"), source: "gemini" });
  } catch {
    return res.json({
      success: true,
      source: "fallback",
      briefing: {
        headline: critical.length ? `${critical.length} critical issue${critical.length > 1 ? "s" : ""} need attention` : "Ward operations are stable",
        summary: `${active.length} open reports are being tracked. ${topCategory} is the most frequent active category.`,
        priorityAction: critical.length ? `Assign a response team to the critical ${topCategory.toLowerCase()} reports first.` : `Review the ${topCategory.toLowerCase()} queue and confirm department ownership.`,
        riskLevel: critical.length > 2 ? "high" : critical.length ? "medium" : "low"
      }
    });
  }
});

// Gemini AI Proxy endpoint for polishing and refining voice transcription
app.post("/api/gemini/polish", async (req, res) => {
  try {
    const { text, language } = req.body;
    if (!text || text.trim() === "") {
      return res.json({ success: true, polishedText: "" });
    }
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `You are an expert civic communication assistant. Clean up this spoken citizen complaint.
        Spoken text: "${text}"
        Spoken Language / Context: ${language || 'English/Indian Local Language'}

        Instructions:
        1. Correct spelling mistakes, voice recognition errors (e.g., "hsr loyout" to "HSR Layout", "pote hole" to "pothole", "garbeg" to "garbage").
        2. Remove stutters, filler words, or awkward speech repetition.
        3. Keep names of landmarks, locations, and specific streets intact.
        4. Expand shorthand terms into proper words.
        5. Translate to grammatically correct, professional, actionable English if the input is written in another script or includes local words (like "kachra", "paani", "naala").
        6. Retain all factual details.
        7. Return ONLY the polished final description. Do not include any introductory, explaining, or concluding sentences. Just return the text itself.`,
    });

    res.json({ success: true, polishedText: (response.text || text).trim() });
  } catch (error: any) {
    console.error("Gemini Polish Error:", error);
    res.json({ success: true, polishedText: req.body.text || "" });
  }
});

// Gemini AI Proxy endpoint for Navi Mascot Conversation
app.post("/api/gemini/mascot", async (req, res) => {
  try {
    const { prompt, userName, ward, history = [] } = req.body;
    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ success: false, message: "A message is required." });
    }
    const ai = getGeminiClient();

    const conversation = Array.isArray(history)
      ? history
        .filter((message: any) => message && (message.role === "user" || message.role === "model") && typeof message.text === "string")
        .slice(-10)
        .map((message: any) => ({
          role: message.role,
          parts: [{ text: message.text.slice(0, 2000) }]
        }))
      : [];

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        ...conversation,
        { role: "user", parts: [{ text: prompt.trim().slice(0, 4000) }] }
      ],
      config: {
        systemInstruction: `You are Navi, a super-friendly, intelligent Indian civic AI assistant inside the "CivicPulse" application.
          The user's name is "${userName || 'friend'}". They live in "${ward || 'their local ward'}".
          Give accurate, practical answers. You can explain civic services, reporting steps, issue status, civic karma, and general questions. If you do not know a location-specific fact, say so and suggest how the citizen can verify it.
          Keep replies concise (2-4 sentences), friendly, and do not claim to have contacted authorities unless the app confirms it. Add one suitable emoji at the end.`
      }
    });

    const answer = response.text?.trim();
    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }
    res.json({ success: true, response: answer, source: "gemini" });
  } catch (error: any) {
    console.error("Gemini Mascot Error:", error?.message || error);
    const friendlyFallback = getMascotHeuristicResponse(req.body.prompt, req.body.userName, req.body.ward);
    const hasApiKey = Boolean(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY);
    res.json({
      success: true,
      response: hasApiKey ? friendlyFallback : `${friendlyFallback}\n\nGemini is not configured yet. Add GEMINI_API_KEY to the server .env file for live answers.`,
      source: "fallback",
      aiConfigured: hasApiKey
    });
  }
});

// ==========================================
// SERVING APP
// ==========================================

app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("API request failed:", error);
  res.status(500).json({ success: false, message: "The database request failed. Check the server logs." });
});

async function startServer() {
  await mongoClient.connect();
  const database = mongoClient.db(MONGODB_DB_NAME);
  issueCollection = database.collection<CivicIssue>("issues");
  userCollection = database.collection<StoredUser>("users");
  await issueCollection.createIndex({ id: 1 }, { unique: true });
  await userCollection.createIndex({ email: 1 }, { unique: true });

  if (await issueCollection.estimatedDocumentCount() === 0) {
    await issueCollection.insertMany(seedIssues);
  }
  console.log(`Connected to MongoDB database "${MONGODB_DB_NAME}".`);

  if (process.env.NODE_ENV === "production") {
    const distPath = path.join(process.cwd(), "client", "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(error => {
  console.error("Could not start CivicPulse. Check MONGODB_URI and confirm MongoDB is reachable.", error);
  process.exitCode = 1;
});
