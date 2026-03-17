import "dotenv/config";
import cors from "cors";
import express from "express";
import { z } from "zod";

const app = express();
const port = Number(process.env.API_PORT || 4000);
const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
let applicationId = 1;
let resumeVersionId = 1;
const applicationStore = [];
const resumeVersionStore = [];

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "api", timestamp: new Date().toISOString() });
});

const scoreRequestSchema = z.object({
  resumeText: z.string().min(20),
  jobDescriptionText: z.string().min(20)
});

const resumeOnlySchema = z.object({
  resumeText: z.string().min(20)
});

const rewriteSchema = z.object({
  text: z.string().min(10)
});

const companyResearchSchema = z.object({
  companyName: z.string().min(2),
  industryHint: z.string().optional()
});

const salarySchema = z.object({
  jobDescriptionText: z.string().min(20),
  location: z.string().min(2)
});

const applicationsSchema = z.object({
  applications: z.array(
    z.object({
      company: z.string(),
      role: z.string(),
      status: z.enum(["saved", "applied", "interview", "offer", "rejected"])
    })
  )
});

const applicationSchema = z.object({
  company: z.string().min(2),
  role: z.string().min(2),
  status: z.enum(["saved", "applied", "interview", "offer", "rejected"]),
  notes: z.string().optional().default("")
});

const versionSchema = z.object({
  title: z.string().min(2),
  resumeText: z.string().min(20),
  jobDescriptionText: z.string().min(20)
});

const companySchema = z.object({
  companyName: z.string().min(2),
  jobDescriptionText: z.string().min(20)
});

const networkingSchema = z.object({
  companyName: z.string().min(2),
  jobDescriptionText: z.string().min(20)
});

const onlineJobSearchSchema = z.object({
  query: z.string().min(2),
  limit: z.number().int().min(1).max(20).optional()
});

const articleSchema = z.object({
  roleTitle: z.string().min(2),
  jobDescriptionText: z.string().min(20)
});

function tokenize(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

function uniqueWords(text) {
  return Array.from(new Set(tokenize(text)));
}

function topKeywords(text, limit = 12) {
  const stopWords = new Set([
    "and", "the", "for", "with", "you", "are", "your", "this", "that", "have", "from", "will", "our",
    "job", "role", "must", "should", "years", "experience", "team", "work", "using", "skills"
  ]);

  const counts = new Map();
  for (const token of tokenize(text)) {
    if (stopWords.has(token)) {
      continue;
    }
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function sentenceCase(text) {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function normalizeToken(token) {
  return token.replace(/[^a-z0-9+#.]/g, "").trim();
}

function cleanTopKeywords(text, limit = 12) {
  return topKeywords(text, limit)
    .map(normalizeToken)
    .filter((token) => token.length > 2);
}

function buildCareerArticles(roleTitle, keywords) {
  const normalizedRole = roleTitle.toLowerCase();
  const isEngineering = normalizedRole.includes("engineer") || normalizedRole.includes("developer") || keywords.includes("react") || keywords.includes("node");

  const base = [
    {
      title: "How to Write a Resume That Gets Interviews",
      source: "Indeed Career Guide",
      url: "https://www.indeed.com/career-advice/resumes-cover-letters/how-to-make-a-resume"
    },
    {
      title: "STAR Method for Behavioral Interviews",
      source: "The Muse",
      url: "https://www.themuse.com/advice/star-interview-method"
    },
    {
      title: "How to Network for Jobs",
      source: "Harvard Business Review",
      url: "https://hbr.org/2022/02/a-beginners-guide-to-networking"
    }
  ];

  if (isEngineering) {
    base.unshift(
      {
        title: "Developer Roadmaps and Skill Paths",
        source: "roadmap.sh",
        url: "https://roadmap.sh/"
      },
      {
        title: "Engineering Interview Preparation Guide",
        source: "freeCodeCamp",
        url: "https://www.freecodecamp.org/news/coding-interviews-for-dummies-5e048933b82b/"
      }
    );
  }

  return base.slice(0, 6);
}

function extractSections(resumeText) {
  const headingRegex = /(experience|education|skills|projects|summary)\s*/gi;
  const matches = [...resumeText.matchAll(headingRegex)];

  if (matches.length === 0) {
    return {
      summary: resumeText.slice(0, 260),
      experience: "",
      education: "",
      skills: "",
      projects: ""
    };
  }

  const sections = {
    summary: "",
    experience: "",
    education: "",
    skills: "",
    projects: ""
  };

  for (let index = 0; index < matches.length; index += 1) {
    const current = matches[index];
    const next = matches[index + 1];
    const key = current[1].toLowerCase();
    const start = current.index + current[0].length;
    const end = next ? next.index : resumeText.length;
    sections[key] = resumeText.slice(start, end).trim();
  }

  return sections;
}

function extractSoftSkills(text) {
  const dictionary = [
    "communication", "leadership", "mentoring", "collaboration", "ownership", "adaptability", "stakeholder",
    "presentation", "problem-solving", "teamwork", "planning", "coordination"
  ];
  const tokens = new Set(uniqueWords(text));
  return dictionary.filter((word) => tokens.has(word));
}

function seniorityFromJob(jobDescriptionText) {
  const text = jobDescriptionText.toLowerCase();
  if (text.includes("principal") || text.includes("staff") || text.includes("lead")) return "senior";
  if (text.includes("senior") || text.includes("5+") || text.includes("7+")) return "senior";
  if (text.includes("junior") || text.includes("entry")) return "junior";
  return "mid";
}

function getScoreBand(score) {
  if (score >= 80) return { label: "Strong", icon: "✅", color: "green" };
  if (score >= 60) return { label: "Medium", icon: "⚡", color: "yellow" };
  return { label: "Low", icon: "🔥", color: "red" };
}

function calculateLocalScore(resumeText, jobDescriptionText) {
  const resumeWords = new Set(uniqueWords(resumeText));
  const jobWords = uniqueWords(jobDescriptionText);

  const matched = jobWords.filter((word) => resumeWords.has(word));
  const missing = jobWords.filter((word) => !resumeWords.has(word));

  const keywordCoverage = jobWords.length === 0 ? 0 : Math.round((matched.length / jobWords.length) * 100);
  const fitScore = Math.min(100, Math.round(keywordCoverage * 0.8 + matched.length * 0.6));

  return {
    fitScore,
    keywordCoverage,
    matchedSkills: matched.slice(0, 12),
    missingSkills: missing.slice(0, 12),
    recommendations: [
      "Prioritize quantified achievements in your experience bullets.",
      "Mirror the top required skills from the job description in your skills section.",
      "Add one project that demonstrates direct alignment with the role's core stack."
    ]
  };
}

app.post("/jobs/analyze", (req, res) => {
  const parsed = z.object({ jobDescriptionText: z.string().min(20) }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const keywords = cleanTopKeywords(parsed.data.jobDescriptionText, 40);
  const seniority = seniorityFromJob(parsed.data.jobDescriptionText);
  return res.json({ keywords, totalKeywords: keywords.length, seniority });
});

app.post("/jobs/online-search", async (req, res) => {
  const parsed = onlineJobSearchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const limit = parsed.data.limit || 10;

  try {
    const remoteUrl = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(parsed.data.query)}`;
    const response = await fetch(remoteUrl);
    if (!response.ok) {
      throw new Error("Remotive lookup failed");
    }

    const payload = await response.json();
    const jobs = (payload.jobs || []).slice(0, limit).map((job) => ({
      title: job.title,
      company: job.company_name,
      location: job.candidate_required_location || "Remote",
      category: job.category,
      publicationDate: job.publication_date,
      url: job.url
    }));

    if (jobs.length === 0) {
      const fallback = [
        {
          title: `${sentenceCase(parsed.data.query)} (Sample)` ,
          company: "Example Tech",
          location: "Remote - US",
          category: "Software Development",
          publicationDate: new Date().toISOString(),
          url: "https://remotive.com/"
        },
        {
          title: `${sentenceCase(parsed.data.query)} (Sample)` ,
          company: "Northwind Labs",
          location: "Canada / Remote",
          category: "Software Development",
          publicationDate: new Date().toISOString(),
          url: "https://remotive.com/"
        }
      ];

      return res.json({ jobs: fallback.slice(0, limit), source: "Remotive", notice: "Live results were empty, showing sample opportunities." });
    }

    return res.json({ jobs, source: "Remotive" });
  } catch {
    return res.json({
      jobs: [],
      source: "Remotive",
      notice: "Could not fetch online jobs right now. Try again in a moment."
    });
  }
});

app.post("/career/articles", (req, res) => {
  const parsed = articleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const keywords = cleanTopKeywords(parsed.data.jobDescriptionText, 10);
  const articles = buildCareerArticles(parsed.data.roleTitle, keywords);
  return res.json({ articles });
});

app.post("/resume/parse", (req, res) => {
  const parsed = resumeOnlySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const sections = extractSections(parsed.data.resumeText);
  const softSkills = extractSoftSkills(parsed.data.resumeText);
  const tokens = cleanTopKeywords(parsed.data.resumeText, 24);
  return res.json({
    sections,
    detectedSkills: tokens,
    softSkills
  });
});

app.post("/match/score", async (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  try {
    const response = await fetch(`${aiServiceUrl}/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data)
    });

    if (response.ok) {
      const aiScore = await response.json();
      const scoreBand = getScoreBand(aiScore.fitScore || 0);
      return res.json({ ...aiScore, scoreBand });
    }
  } catch {
    // Fall through to local scoring when AI service is not reachable.
  }

  const localScore = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  return res.json({ ...localScore, scoreBand: getScoreBand(localScore.fitScore) });
});

app.post("/resume/tailor", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const score = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  const tailoredSummary = [
    "Results-driven engineer with practical experience shipping full-stack features.",
    `Strong alignment with role keywords including: ${score.matchedSkills.slice(0, 6).join(", ") || "core engineering skills"}.`,
    "Focused on measurable outcomes, clean architecture, and cross-functional execution."
  ].join(" ");

  return res.json({
    tailoredSummary,
    improvementAreas: score.missingSkills,
    suggestions: score.recommendations,
    changeHighlights: {
      add: score.matchedSkills.slice(0, 6).map((skill) => `Add stronger evidence for ${skill}.`),
      fix: score.missingSkills.slice(0, 6).map((skill) => `Fix gap by adding ${skill} proof in experience bullets.`)
    }
  });
});

app.post("/resume/multi-version", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const score = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  const top = cleanTopKeywords(parsed.data.jobDescriptionText, 6);
  const baseLine = score.matchedSkills.slice(0, 4).join(", ") || "full-stack execution";

  return res.json({
    versions: [
      {
        id: "minimalist",
        title: "Minimalist ATS Version",
        summary: `Outcome-driven engineer focused on ${baseLine}. Emphasis on clarity and ATS-friendly phrasing.`,
        focus: top.slice(0, 3)
      },
      {
        id: "modern",
        title: "Modern Product Version",
        summary: `Product-minded builder shipping measurable improvements across ${baseLine}. Balanced technical depth and business outcomes.`,
        focus: top.slice(1, 4)
      },
      {
        id: "creative",
        title: "Creative Storytelling Version",
        summary: `Narrative-style profile highlighting cross-functional wins and signature projects tied to ${baseLine}.`,
        focus: top.slice(2, 5)
      }
    ]
  });
});

app.post("/keyword-density", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const resumeTokens = tokenize(parsed.data.resumeText);
  const resumeCountMap = new Map();
  for (const token of resumeTokens) {
    resumeCountMap.set(token, (resumeCountMap.get(token) || 0) + 1);
  }

  const keywords = cleanTopKeywords(parsed.data.jobDescriptionText, 12);
  const density = keywords.map((keyword) => {
    const count = resumeCountMap.get(keyword) || 0;
    const state = count === 0 ? "underused" : count > 4 ? "overused" : "balanced";
    return { keyword, count, state };
  });

  return res.json({ density });
});

app.post("/soft-skills/analyze", (req, res) => {
  const parsed = resumeOnlySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const found = extractSoftSkills(parsed.data.resumeText);
  const recommended = ["communication", "leadership", "stakeholder", "ownership"].filter((skill) => !found.includes(skill));
  return res.json({
    found,
    recommended,
    rewriteTips: recommended.map((skill) => `Include one accomplishment sentence that demonstrates ${skill}.`)
  });
});

app.post("/projects/recommend", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const keywords = cleanTopKeywords(parsed.data.jobDescriptionText, 4);
  const suggestions = keywords.map((keyword) => ({
    title: `${keyword.toUpperCase()} Impact Project`,
    summary: `Highlight a project that proves delivery of ${keyword} with a measurable outcome.`
  }));

  return res.json({ suggestions });
});

app.post("/company/research", (req, res) => {
  const parsed = companySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const lower = parsed.data.jobDescriptionText.toLowerCase();
  const culture = lower.includes("fast") || lower.includes("startup") ? "fast-paced" : "structured";
  const tone = culture === "fast-paced" ? "direct and energetic" : "clear and professional";
  return res.json({
    companyName: parsed.data.companyName,
    estimatedCulture: culture,
    resumeToneRecommendation: tone,
    notes: [
      "Mirror the language style from the job description.",
      "Match evidence and impact metrics to business outcomes.",
      "Keep summary focused on role-relevant accomplishments."
    ]
  });
});

app.post("/networking/recommendations", (req, res) => {
  const parsed = networkingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const keywords = cleanTopKeywords(parsed.data.jobDescriptionText, 4);
  return res.json({
    targets: [
      {
        type: "Hiring Manager",
        suggestion: `Find the engineering manager at ${parsed.data.companyName} and reference ${keywords[0] || "role priorities"}.`
      },
      {
        type: "Team Engineer",
        suggestion: `Connect with an IC on the team and ask about day-to-day use of ${keywords[1] || "the stack"}.`
      },
      {
        type: "Recruiter",
        suggestion: `Message recruiter with a concise fit summary tied to ${keywords[2] || "core requirements"}.`
      }
    ],
    outreachTemplate: `Hi, I am exploring the ${parsed.data.companyName} opportunity and noticed strong overlap in ${keywords.join(", ")}. I would appreciate a quick conversation about team goals and impact expectations.`
  });
});

app.post("/dashboard/summary", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const score = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  const atsApprox = Math.max(45, Math.min(100, score.keywordCoverage + 20));
  const readiness = Math.round((score.fitScore * 0.55) + (atsApprox * 0.45));

  return res.json({
    kpis: {
      matchScore: score.fitScore,
      atsScore: atsApprox,
      readinessScore: readiness,
      missingSkills: score.missingSkills.length
    }
  });
});

app.post("/cover-letter/generate", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const { resumeText, jobDescriptionText } = parsed.data;
  const jobKeywords = topKeywords(jobDescriptionText, 6);
  const intro = "Dear Hiring Team,";
  const bodyA = "I am excited to apply for this role because it aligns strongly with my background in building measurable product outcomes.";
  const bodyB = `My experience directly supports your needs in ${jobKeywords.join(", ") || "full-stack delivery"}, and I have consistently delivered work that improves team velocity and product quality.`;
  const bodyC = "I would value the opportunity to contribute with a customer-focused, data-informed, and collaborative approach.";
  const closing = "Thank you for your time and consideration. I would welcome the chance to discuss how I can support your team.";

  const letter = [intro, "", bodyA, "", bodyB, "", bodyC, "", closing, "", "Sincerely,", "Candidate"].join("\n");

  return res.json({ coverLetter: letter });
});

app.post("/interview/questions", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const keywords = topKeywords(parsed.data.jobDescriptionText, 8);
  const questions = [
    "Walk me through a project where you improved a measurable business metric.",
    "How do you decide architecture trade-offs under time constraints?",
    "Describe a challenging bug you diagnosed and fixed end-to-end.",
    `Tell me about your practical experience with ${keywords[0] || "the core stack"}.`,
    `How have you used ${keywords[1] || "testing"} to improve release confidence?`,
    "Describe a situation where stakeholder requirements changed late and how you adapted.",
    "How do you prioritize technical debt against feature delivery?",
    "What would your first 30 days look like in this role?"
  ];

  return res.json({ questions });
});

app.post("/skills/roadmap", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const score = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  const roadmap = score.missingSkills.slice(0, 6).map((skill, index) => ({
    month: index + 1,
    focusSkill: skill,
    goal: `Complete one project milestone demonstrating ${skill}.`,
    recommendedResourceType: index % 2 === 0 ? "Course" : "Hands-on tutorial"
  }));

  return res.json({ roadmap });
});

app.post("/salary/estimate", (req, res) => {
  const parsed = salarySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const seniority = seniorityFromJob(parsed.data.jobDescriptionText);
  const base = seniority === "senior" ? 145000 : seniority === "junior" ? 85000 : 115000;
  const locationBonus = parsed.data.location.toLowerCase().includes("san francisco") ? 25000 : 10000;
  return res.json({
    rangeLow: base - 10000,
    rangeHigh: base + locationBonus,
    currency: "USD",
    estimatedBenefits: ["Health", "Retirement", "Learning budget"]
  });
});

app.post("/notifications/recommend", (req, res) => {
  const parsed = scoreRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const score = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  const notes = [
    `Resume match is ${score.fitScore}%. Re-run tailoring after updating missing skills.`,
    "Set a reminder to refresh your resume every 14 days.",
    "Track interview outcomes to improve future tailoring prompts."
  ];
  return res.json({ notifications: notes });
});

app.post("/career/suggestions", (req, res) => {
  const parsed = resumeOnlySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const resumeWords = new Set(uniqueWords(parsed.data.resumeText));
  const tracks = [
    {
      role: "Full Stack Engineer",
      confidence: resumeWords.has("react") && resumeWords.has("node") ? 86 : 68
    },
    {
      role: "Platform Engineer",
      confidence: resumeWords.has("docker") || resumeWords.has("kubernetes") ? 81 : 63
    },
    {
      role: "Technical Product Engineer",
      confidence: resumeWords.has("analytics") || resumeWords.has("stakeholder") ? 74 : 61
    }
  ];

  return res.json({ suggestions: tracks.sort((a, b) => b.confidence - a.confidence) });
});

app.post("/ats/check", (req, res) => {
  const parsed = resumeOnlySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const text = parsed.data.resumeText;
  const hasEmail = /\b\S+@\S+\.\S+\b/.test(text);
  const hasPhone = /\+?\d[\d\s().-]{7,}/.test(text);
  const sections = ["experience", "skills", "education"];
  const lower = text.toLowerCase();
  const missingSections = sections.filter((section) => !lower.includes(section));

  const score = Math.max(35, 100 - missingSections.length * 12 - (hasEmail ? 0 : 10) - (hasPhone ? 0 : 10));
  const warnings = [];

  if (!hasEmail) warnings.push("Add a professional email address in the contact section.");
  if (!hasPhone) warnings.push("Add a phone number for ATS/recruiter contactability.");
  if (missingSections.length > 0) warnings.push(`Add explicit ATS-friendly headings: ${missingSections.join(", ")}.`);

  return res.json({
    atsScore: score,
    warnings,
    checks: {
      hasEmail,
      hasPhone,
      hasCoreSections: missingSections.length === 0
    }
  });
});

app.post("/content/paraphrase", (req, res) => {
  const parsed = rewriteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const compact = parsed.data.text
    .replace(/\s+/g, " ")
    .replace(/\bresponsible for\b/gi, "delivered")
    .replace(/\bworked on\b/gi, "executed")
    .trim();

  const improved = compact.endsWith(".") ? compact : `${compact}.`;
  return res.json({ paraphrasedText: improved });
});


app.post("/applications", (req, res) => {
  const parsed = applicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const record = {
    id: applicationId,
    createdAt: new Date().toISOString(),
    ...parsed.data
  };
  applicationId += 1;
  applicationStore.unshift(record);
  return res.json(record);
});

app.get("/applications", (_req, res) => {
  return res.json({ applications: applicationStore });
});

app.post("/resume/versions", (req, res) => {
  const parsed = versionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const score = calculateLocalScore(parsed.data.resumeText, parsed.data.jobDescriptionText);
  const version = {
    id: resumeVersionId,
    createdAt: new Date().toISOString(),
    title: parsed.data.title,
    fitScore: score.fitScore,
    resumeText: parsed.data.resumeText,
    jobDescriptionText: parsed.data.jobDescriptionText
  };
  resumeVersionId += 1;
  resumeVersionStore.unshift(version);
  return res.json(version);
});

app.get("/resume/versions", (_req, res) => {
  return res.json({ versions: resumeVersionStore });
});

app.listen(port, () => {
  console.log(`ResuMatch API listening on http://localhost:${port}`);
});
