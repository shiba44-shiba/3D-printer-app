import { DragEvent, useEffect, useMemo, useState } from "react";

type TabKey = "resume" | "job" | "analytics" | "learning" | "applications";
type ThemeKey = "light" | "dark";
type TemplateKey = "minimalist" | "modern" | "creative";

type MatchResponse = {
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  keywordCoverage: number;
  recommendations: string[];
  scoreBand: {
    label: string;
    icon: string;
    color: string;
  };
};

type TailorResponse = {
  tailoredSummary: string;
  improvementAreas: string[];
  suggestions: string[];
  changeHighlights: {
    add: string[];
    fix: string[];
  };
};

type AtsResponse = {
  atsScore: number;
  warnings: string[];
  checks: {
    hasEmail: boolean;
    hasPhone: boolean;
    hasCoreSections: boolean;
  };
};

type KeywordDensityItem = {
  keyword: string;
  count: number;
  state: "underused" | "overused" | "balanced";
};

type ResumeParseResponse = {
  sections: Record<string, string>;
  detectedSkills: string[];
  softSkills: string[];
};

type JobAnalysisResponse = {
  keywords: string[];
  totalKeywords: number;
  seniority: string;
};

type RoadmapItem = {
  month: number;
  focusSkill: string;
  goal: string;
  recommendedResourceType: string;
};

type EditableSuggestion = {
  id: string;
  text: string;
  type: "add" | "fix";
  reason: string;
};

type CareerSuggestion = {
  role: string;
  confidence: number;
};

type ProjectSuggestion = {
  title: string;
  summary: string;
};

type AppRecord = {
  id: number;
  company: string;
  role: string;
  status: "saved" | "applied" | "interview" | "offer" | "rejected";
  notes: string;
  createdAt: string;
};

type ResumeVersion = {
  id: number;
  createdAt: string;
  title: string;
  fitScore: number;
  resumeText: string;
  jobDescriptionText: string;
};

type MultiVersion = {
  id: string;
  title: string;
  summary: string;
  focus: string[];
};

type NetworkingPayload = {
  targets: Array<{
    type: string;
    suggestion: string;
  }>;
  outreachTemplate: string;
};

type DashboardSummary = {
  kpis: {
    matchScore: number;
    atsScore: number;
    readinessScore: number;
    missingSkills: number;
  };
};

type OnlineJob = {
  title: string;
  company: string;
  location: string;
  category: string;
  publicationDate: string;
  url: string;
};

type CareerArticle = {
  title: string;
  source: string;
  url: string;
};

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: "resume", label: "Resume" },
  { key: "job", label: "Job Matches" },
  { key: "analytics", label: "Analytics" },
  { key: "learning", label: "Learning" },
  { key: "applications", label: "Applications" }
];

const wizardSteps = ["Upload Resume", "Add Job", "AI Suggestions", "Tailored Resume", "Download/Apply"];

const starterResume = `Software Engineer
Email: alex@example.com
Phone: +1 555 123 4567

Summary
Product-focused engineer delivering user-facing and backend systems with measurable impact.

Experience
Built internal React dashboard that reduced report prep time by 45%.
Implemented Node.js APIs and PostgreSQL data models.
Worked with Docker and CI/CD workflows.

Skills
React, TypeScript, Node.js, PostgreSQL, AWS, REST API, Testing

Education
B.S. Computer Science`;

const starterJob = `We are hiring a Full Stack Engineer with React, TypeScript, Node.js, PostgreSQL, and AWS experience.
Candidates should be comfortable with REST APIs, testing, agile delivery, and collaboration.`;

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("resume");
  const [wizardStep, setWizardStep] = useState(0);
  const [theme, setTheme] = useState<ThemeKey>("light");
  const [template, setTemplate] = useState<TemplateKey>("modern");
  const [health, setHealth] = useState("unknown");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dropMessage, setDropMessage] = useState("Drop TXT resume file here or click into the textarea below.");

  const [resumeText, setResumeText] = useState(starterResume);
  const [jobText, setJobText] = useState(starterJob);
  const [rewriteInput, setRewriteInput] = useState("Responsible for building web apps and worked on backend services for team delivery.");
  const [versionTitle, setVersionTitle] = useState("Targeted Version");
  const [companyName, setCompanyName] = useState("Acme Inc");
  const [location, setLocation] = useState("Remote");

  const [match, setMatch] = useState<MatchResponse | null>(null);
  const [tailor, setTailor] = useState<TailorResponse | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [ats, setAts] = useState<AtsResponse | null>(null);
  const [parsedResume, setParsedResume] = useState<ResumeParseResponse | null>(null);
  const [jobAnalysis, setJobAnalysis] = useState<JobAnalysisResponse | null>(null);
  const [keywordDensity, setKeywordDensity] = useState<KeywordDensityItem[]>([]);
  const [editableSuggestions, setEditableSuggestions] = useState<EditableSuggestion[]>([]);
  const [interviewQuestions, setInterviewQuestions] = useState<string[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [careerSuggestions, setCareerSuggestions] = useState<CareerSuggestion[]>([]);
  const [projectSuggestions, setProjectSuggestions] = useState<ProjectSuggestion[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [paraphrasedText, setParaphrasedText] = useState("");
  const [companyResearch, setCompanyResearch] = useState<{ estimatedCulture: string; resumeToneRecommendation: string; notes: string[] } | null>(null);
  const [salaryEstimate, setSalaryEstimate] = useState<{ rangeLow: number; rangeHigh: number; currency: string; estimatedBenefits: string[] } | null>(null);
  const [multiVersions, setMultiVersions] = useState<MultiVersion[]>([]);
  const [networking, setNetworking] = useState<NetworkingPayload | null>(null);
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null);
  const [jobSearchQuery, setJobSearchQuery] = useState("full stack engineer");
  const [onlineJobs, setOnlineJobs] = useState<OnlineJob[]>([]);
  const [articleLinks, setArticleLinks] = useState<CareerArticle[]>([]);

  const [applications, setApplications] = useState<AppRecord[]>([]);
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [applicationCompany, setApplicationCompany] = useState("Acme Inc");
  const [applicationRole, setApplicationRole] = useState("Full Stack Engineer");
  const [applicationStatus, setApplicationStatus] = useState<AppRecord["status"]>("saved");
  const [applicationNotes, setApplicationNotes] = useState("Tailored resume ready");

  const canUseResumeAndJob = useMemo(() => resumeText.trim().length > 20 && jobText.trim().length > 20, [resumeText, jobText]);
  const canUseResumeOnly = useMemo(() => resumeText.trim().length > 20, [resumeText]);
  const matchEmoji = match?.scoreBand?.icon || "⚡";
  const matchedCount = match?.matchedSkills.length || 0;
  const missingCount = match?.missingSkills.length || 0;
  const piePercent = matchedCount + missingCount === 0 ? 50 : Math.round((matchedCount / (matchedCount + missingCount)) * 100);

  useEffect(() => {
    void refreshTrackers();
  }, []);

  async function apiPost<T>(path: string, body: object, action: string): Promise<T> {
    setBusyAction(action);
    setError(null);
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });
      if (!response.ok) {
        throw new Error(`Request failed for ${action}`);
      }
      return (await response.json()) as T;
    } finally {
      setBusyAction(null);
    }
  }

  async function apiGet<T>(path: string, action: string): Promise<T> {
    setBusyAction(action);
    setError(null);
    try {
      const response = await fetch(path);
      if (!response.ok) {
        throw new Error(`Request failed for ${action}`);
      }
      return (await response.json()) as T;
    } finally {
      setBusyAction(null);
    }
  }

  async function refreshTrackers() {
    try {
      const [appPayload, versionPayload] = await Promise.all([
        apiGet<{ applications: AppRecord[] }>("/api/applications", "Loading applications"),
        apiGet<{ versions: ResumeVersion[] }>("/api/resume/versions", "Loading versions")
      ]);
      setApplications(appPayload.applications || []);
      setVersions(versionPayload.versions || []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function checkHealth() {
    try {
      const response = await fetch("/api/health");
      if (!response.ok) {
        throw new Error("Health check failed");
      }
      const payload = await response.json();
      setHealth(payload.status || "ok");
    } catch {
      setHealth("offline");
    }
  }

  async function runWorkflowStep() {
    if (wizardStep === 0 && canUseResumeOnly) {
      await runResumeParse();
      setActiveTab("job");
      setWizardStep(1);
      return;
    }
    if (wizardStep === 1 && canUseResumeAndJob) {
      await runJobAnalyze();
      setWizardStep(2);
      return;
    }
    if (wizardStep === 2 && canUseResumeAndJob) {
      await runAISuggestions();
      setWizardStep(3);
      return;
    }
    if (wizardStep === 3 && canUseResumeAndJob) {
      await runCoverLetter();
      setActiveTab("applications");
      setWizardStep(4);
    }
  }

  async function runResumeParse() {
    if (!canUseResumeOnly) return;
    try {
      const payload = await apiPost<ResumeParseResponse>("/api/resume/parse", { resumeText }, "Resume Parser");
      setParsedResume(payload);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runJobAnalyze() {
    if (!canUseResumeAndJob) return;
    try {
      const payload = await apiPost<JobAnalysisResponse>("/api/jobs/analyze", { jobDescriptionText: jobText }, "Job Analyzer");
      setJobAnalysis(payload);
      const companyPayload = await apiPost<{ estimatedCulture: string; resumeToneRecommendation: string; notes: string[] }>(
        "/api/company/research",
        { companyName, jobDescriptionText: jobText },
        "Company Research"
      );
      setCompanyResearch(companyPayload);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  function buildEditableSuggestions(payload: TailorResponse) {
    const adds = payload.changeHighlights.add.map((text, index) => ({
      id: `add-${index}`,
      text,
      type: "add" as const,
      reason: "Keyword alignment and impact clarity"
    }));
    const fixes = payload.changeHighlights.fix.map((text, index) => ({
      id: `fix-${index}`,
      text,
      type: "fix" as const,
      reason: "Skill gap reduction for match score"
    }));
    setEditableSuggestions([...adds, ...fixes]);
  }

  async function runAISuggestions() {
    if (!canUseResumeAndJob) return;
    try {
      const [
        scorePayload,
        tailorPayload,
        atsPayload,
        densityPayload,
        softPayload,
        projectPayload,
        roadmapPayload,
        interviewPayload,
        careerPayload,
        notificationPayload,
        salaryPayload
      ] = await Promise.all([
        apiPost<MatchResponse>("/api/match/score", { resumeText, jobDescriptionText: jobText }, "Match Scorer"),
        apiPost<TailorResponse>("/api/resume/tailor", { resumeText, jobDescriptionText: jobText }, "Resume Tailor"),
        apiPost<AtsResponse>("/api/ats/check", { resumeText }, "ATS Check"),
        apiPost<{ density: KeywordDensityItem[] }>("/api/keyword-density", { resumeText, jobDescriptionText: jobText }, "Keyword Density"),
        apiPost<{ found: string[]; recommended: string[]; rewriteTips: string[] }>("/api/soft-skills/analyze", { resumeText }, "Soft Skill Analyzer"),
        apiPost<{ suggestions: ProjectSuggestion[] }>("/api/projects/recommend", { resumeText, jobDescriptionText: jobText }, "Project Optimizer"),
        apiPost<{ roadmap: RoadmapItem[] }>("/api/skills/roadmap", { resumeText, jobDescriptionText: jobText }, "Skill Gap Advisor"),
        apiPost<{ questions: string[] }>("/api/interview/questions", { resumeText, jobDescriptionText: jobText }, "Interview Coach"),
        apiPost<{ suggestions: CareerSuggestion[] }>("/api/career/suggestions", { resumeText }, "Career Suggestions"),
        apiPost<{ notifications: string[] }>("/api/notifications/recommend", { resumeText, jobDescriptionText: jobText }, "Notification Planner"),
        apiPost<{ rangeLow: number; rangeHigh: number; currency: string; estimatedBenefits: string[] }>(
          "/api/salary/estimate",
          { jobDescriptionText: jobText, location },
          "Salary Predictor"
        )
      ]);

      setMatch(scorePayload);
      setTailor(tailorPayload);
      buildEditableSuggestions(tailorPayload);
      setAts(atsPayload);
      setKeywordDensity(densityPayload.density || []);
      setRoadmap(roadmapPayload.roadmap || []);
      setInterviewQuestions(interviewPayload.questions || []);
      setCareerSuggestions(careerPayload.suggestions || []);
      setProjectSuggestions(projectPayload.suggestions || []);
      setNotifications([...(notificationPayload.notifications || []), ...(softPayload.rewriteTips || [])]);
      setSalaryEstimate(salaryPayload);
      const summaryPayload = await apiPost<DashboardSummary>(
        "/api/dashboard/summary",
        { resumeText, jobDescriptionText: jobText },
        "Dashboard Summary"
      );
      setDashboardSummary(summaryPayload);
      setActiveTab("analytics");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runMultiVersionGenerator() {
    if (!canUseResumeAndJob) return;
    try {
      const payload = await apiPost<{ versions: MultiVersion[] }>(
        "/api/resume/multi-version",
        { resumeText, jobDescriptionText: jobText },
        "Multi-Version Generator"
      );
      setMultiVersions(payload.versions || []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runNetworkingRecommendations() {
    if (!canUseResumeAndJob) return;
    try {
      const payload = await apiPost<NetworkingPayload>(
        "/api/networking/recommendations",
        { companyName, jobDescriptionText: jobText },
        "Networking AI"
      );
      setNetworking(payload);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runOnlineHiringSearch() {
    try {
      const payload = await apiPost<{ jobs: OnlineJob[] }>(
        "/api/jobs/online-search",
        { query: jobSearchQuery, limit: 8 },
        "Online Job Search"
      );
      setOnlineJobs(payload.jobs || []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runCareerArticles() {
    try {
      const payload = await apiPost<{ articles: CareerArticle[] }>(
        "/api/career/articles",
        { roleTitle: jobSearchQuery, jobDescriptionText: jobText },
        "Career Article Links"
      );
      setArticleLinks(payload.articles || []);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runCoverLetter() {
    if (!canUseResumeAndJob) return;
    try {
      const payload = await apiPost<{ coverLetter: string }>("/api/cover-letter/generate", { resumeText, jobDescriptionText: jobText }, "Cover Letter Generator");
      setCoverLetter(payload.coverLetter || "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function runParaphrase() {
    if (rewriteInput.trim().length < 10) return;
    try {
      const payload = await apiPost<{ paraphrasedText: string }>("/api/content/paraphrase", { text: rewriteInput }, "Paraphrase AI");
      setParaphrasedText(payload.paraphrasedText || "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function saveResumeVersion() {
    if (!canUseResumeAndJob) return;
    try {
      await apiPost<ResumeVersion>(
        "/api/resume/versions",
        { title: versionTitle, resumeText, jobDescriptionText: jobText },
        "Resume Versioning"
      );
      await refreshTrackers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  async function addApplication() {
    try {
      await apiPost<AppRecord>(
        "/api/applications",
        { company: applicationCompany, role: applicationRole, status: applicationStatus, notes: applicationNotes },
        "Application Tracker"
      );
      await refreshTrackers();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unknown error");
    }
  }

  function applySavedVersion(version: ResumeVersion) {
    setResumeText(version.resumeText);
    setJobText(version.jobDescriptionText);
    setVersionTitle(version.title);
    setActiveTab("resume");
    setDropMessage(`Loaded version: ${version.title}`);
  }

  function updateSuggestion(id: string, text: string) {
    setEditableSuggestions((previous) => previous.map((item) => (item.id === id ? { ...item, text } : item)));
  }

  async function handleResumeDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (lower.endsWith(".txt") || lower.endsWith(".md")) {
      const text = await file.text();
      setResumeText(text);
      setDropMessage(`Loaded ${file.name}`);
      return;
    }

    setDropMessage("PDF/DOCX upload accepted in flow, but this prototype auto-parses TXT/MD directly.");
  }

  return (
    <main className={`page theme-${theme} template-${template}`}>
      <header className="hero">
        <div>
          <p className="eyebrow">ResuMatch AI</p>
          <h1>AI Career Studio</h1>
          <p className="subtitle">Clean dashboard and guided wizard flow from upload resume to add job to AI suggestions to tailored resume and download/apply.</p>
        </div>

        <div className="hero-controls">
          <label>
            Theme
            <select value={theme} onChange={(event) => setTheme(event.target.value as ThemeKey)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label>
            Template
            <select value={template} onChange={(event) => setTemplate(event.target.value as TemplateKey)}>
              <option value="minimalist">Minimalist</option>
              <option value="modern">Modern</option>
              <option value="creative">Creative</option>
            </select>
          </label>
          <button type="button" onClick={checkHealth}>API Health: {health}</button>
        </div>
      </header>

      <section className="wizard">
        {wizardSteps.map((step, index) => (
          <div key={step} className={`step ${wizardStep >= index ? "active" : ""}`}>
            <span>{index + 1}</span>
            <p>{step}</p>
          </div>
        ))}
        <button type="button" onClick={runWorkflowStep} disabled={Boolean(busyAction)}>
          Continue Wizard Step
        </button>
      </section>

      <nav className="tabs">
        {tabs.map((tab) => (
          <button key={tab.key} type="button" className={activeTab === tab.key ? "tab active" : "tab"} onClick={() => setActiveTab(tab.key)}>
            {tab.label}
          </button>
        ))}
      </nav>

      {busyAction && <p className="status">Running: {busyAction}</p>}
      {error && <p className="error">{error}</p>}

      <section className="kpi-row">
        <article className="kpi-card">
          <h3>Match</h3>
          <p>{dashboardSummary?.kpis.matchScore ?? match?.fitScore ?? 0}/100</p>
        </article>
        <article className="kpi-card">
          <h3>ATS</h3>
          <p>{dashboardSummary?.kpis.atsScore ?? ats?.atsScore ?? 0}/100</p>
        </article>
        <article className="kpi-card">
          <h3>Readiness</h3>
          <p>{dashboardSummary?.kpis.readinessScore ?? 0}/100</p>
        </article>
        <article className="kpi-card">
          <h3>Skill Gaps</h3>
          <p>{dashboardSummary?.kpis.missingSkills ?? match?.missingSkills.length ?? 0}</p>
        </article>
      </section>

      {activeTab === "resume" && (
        <section className="layout-two">
          <article className="panel">
            <h2>Resume Input</h2>
            <div className="dropzone" onDrop={handleResumeDrop} onDragOver={(event) => event.preventDefault()}>
              {dropMessage}
            </div>
            <textarea value={resumeText} onChange={(event) => setResumeText(event.target.value)} rows={16} />
            <div className="row">
              <button type="button" onClick={runResumeParse} disabled={!canUseResumeOnly || Boolean(busyAction)}>Parse Resume</button>
              <button type="button" onClick={saveResumeVersion} disabled={!canUseResumeAndJob || Boolean(busyAction)}>Save Version</button>
              <button type="button" onClick={runMultiVersionGenerator} disabled={!canUseResumeAndJob || Boolean(busyAction)}>Generate Multi Versions</button>
            </div>
            <label>
              Version Title
              <input value={versionTitle} onChange={(event) => setVersionTitle(event.target.value)} />
            </label>
          </article>

          <article className="panel">
            <h2>Resume Parser Output</h2>
            {parsedResume ? (
              <>
                <p><strong>Detected Skills:</strong> {parsedResume.detectedSkills.slice(0, 14).join(", ")}</p>
                <p><strong>Soft Skills:</strong> {parsedResume.softSkills.join(", ") || "None detected"}</p>
                <div className="section-list">
                  {Object.entries(parsedResume.sections).map(([key, value]) => (
                    <div key={key}>
                      <h4>{key}</h4>
                      <p>{value || "Not found"}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>Run Resume Parser to get structured JSON-like sections.</p>
            )}

            <h3>Resume Versioning AI</h3>
            <ul className="compact-list">
              {versions.map((version) => (
                <li key={version.id}>
                  <button type="button" className="linklike" onClick={() => applySavedVersion(version)}>
                    {version.title}
                  </button>
                  <span>{version.fitScore}%</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="panel">
            <h2>Multi-Version AI</h2>
            {multiVersions.length === 0 && <p>Generate multiple resume variants for different application styles.</p>}
            <ul>
              {multiVersions.map((version) => (
                <li key={version.id}>
                  <strong>{version.title}</strong>: {version.summary}
                  <div className="chips">{version.focus.map((tag) => <span key={`${version.id}-${tag}`}>{tag}</span>)}</div>
                </li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === "job" && (
        <section className="layout-two">
          <article className="panel">
            <h2>Job Analyzer</h2>
            <textarea value={jobText} onChange={(event) => setJobText(event.target.value)} rows={16} />
            <label>
              Company Name
              <input value={companyName} onChange={(event) => setCompanyName(event.target.value)} />
            </label>
            <label>
              Location
              <input value={location} onChange={(event) => setLocation(event.target.value)} />
            </label>
            <div className="row">
              <button type="button" onClick={runJobAnalyze} disabled={!canUseResumeAndJob || Boolean(busyAction)}>Analyze Job</button>
              <button type="button" onClick={runAISuggestions} disabled={!canUseResumeAndJob || Boolean(busyAction)}>Run AI Suggestions</button>
              <button type="button" onClick={runNetworkingRecommendations} disabled={!canUseResumeAndJob || Boolean(busyAction)}>Networking AI</button>
              <button type="button" onClick={runOnlineHiringSearch} disabled={Boolean(busyAction)}>Search Hiring Locations</button>
              <button type="button" onClick={runCareerArticles} disabled={Boolean(busyAction)}>Career Articles</button>
            </div>
            <label>
              Job Search Query
              <input value={jobSearchQuery} onChange={(event) => setJobSearchQuery(event.target.value)} />
            </label>
          </article>

          <article className="panel">
            <h2>Match + Tone Guidance</h2>
            {match ? (
              <>
                <p className={`score score-${match.scoreBand.color}`}>{matchEmoji} {match.fitScore}/100 ({match.scoreBand.label})</p>
                <p>Keyword coverage: {match.keywordCoverage}%</p>
                <div className="gap-bars">
                  {match.missingSkills.slice(0, 8).map((skill, index) => (
                    <div key={skill} className="bar-row">
                      <span>{skill}</span>
                      <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(20, 100 - index * 10)}%` }} /></div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>Run AI Suggestions to compute fit and skill gaps.</p>
            )}

            {jobAnalysis && <p>Seniority detected: <strong>{jobAnalysis.seniority}</strong></p>}

            {companyResearch && (
              <div className="note">
                <p><strong>Company Research AI:</strong> {companyResearch.estimatedCulture} culture</p>
                <p><strong>Tone Recommendation:</strong> {companyResearch.resumeToneRecommendation}</p>
              </div>
            )}

            {salaryEstimate && (
              <div className="note">
                <p><strong>Salary AI:</strong> {salaryEstimate.currency} {salaryEstimate.rangeLow.toLocaleString()} - {salaryEstimate.rangeHigh.toLocaleString()}</p>
                <p>{salaryEstimate.estimatedBenefits.join(", ")}</p>
              </div>
            )}

            {networking && (
              <div className="note">
                <p><strong>Networking Recommendations</strong></p>
                <ul>
                  {networking.targets.map((item) => (
                    <li key={item.type}><strong>{item.type}:</strong> {item.suggestion}</li>
                  ))}
                </ul>
                <p>{networking.outreachTemplate}</p>
              </div>
            )}
          </article>

          <article className="panel">
            <h2>Where Companies Are Hiring</h2>
            {onlineJobs.length === 0 ? (
              <p>Run Search Hiring Locations to pull live opportunities and locations from online job boards.</p>
            ) : (
              <ul className="job-list">
                {onlineJobs.map((job) => (
                  <li key={`${job.company}-${job.title}-${job.publicationDate}`}>
                    <div>
                      <strong>{job.title}</strong>
                      <p>{job.company} • {job.location}</p>
                    </div>
                    <a href={job.url} target="_blank" rel="noreferrer">View</a>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="panel">
            <h2>How to Get Into This Job</h2>
            {articleLinks.length === 0 ? (
              <p>Run Career Articles to get role-relevant guidance links.</p>
            ) : (
              <ul className="article-list">
                {articleLinks.map((article) => (
                  <li key={article.url}>
                    <a href={article.url} target="_blank" rel="noreferrer">{article.title}</a>
                    <span>{article.source}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </section>
      )}

      {activeTab === "analytics" && (
        <section className="layout-two">
          <article className="panel">
            <h2>Keyword Density AI</h2>
            <ul className="density-list">
              {keywordDensity.map((item) => (
                <li key={item.keyword} className={`density-${item.state}`}>
                  <span>{item.keyword}</span>
                  <strong>{item.count}</strong>
                </li>
              ))}
            </ul>

            <h3>Skill Gap Pie</h3>
            <div className="pie" style={{ background: `conic-gradient(#2ca66f ${piePercent}%, #d9544f ${piePercent}% 100%)` }} />
            <p>{piePercent}% matched, {100 - piePercent}% missing</p>
          </article>

          <article className="panel">
            <h2>AI Suggestions (Click to Edit)</h2>
            <p>Green means add. Red means fix. Hover the info tag for why each suggestion exists.</p>
            <ul className="suggestion-list">
              {editableSuggestions.map((suggestion) => (
                <li key={suggestion.id} className={suggestion.type === "add" ? "suggestion-add" : "suggestion-fix"}>
                  <span className="tooltip" title={suggestion.reason}>i</span>
                  <input value={suggestion.text} onChange={(event) => updateSuggestion(suggestion.id, event.target.value)} />
                </li>
              ))}
            </ul>

            {tailor && (
              <div className="note">
                <h3>Tailored Summary</h3>
                <p>{tailor.tailoredSummary}</p>
              </div>
            )}
          </article>
        </section>
      )}

      {activeTab === "learning" && (
        <section className="layout-two">
          <article className="panel">
            <h2>Learning and Upskilling</h2>
            <ul>
              {roadmap.map((item) => (
                <li key={`${item.month}-${item.focusSkill}`}>Month {item.month}: {item.focusSkill} - {item.goal}</li>
              ))}
            </ul>
            <h3>Project/Portfolio AI</h3>
            <ul>
              {projectSuggestions.map((item) => (
                <li key={item.title}><strong>{item.title}</strong>: {item.summary}</li>
              ))}
            </ul>
          </article>

          <article className="panel">
            <h2>Interview Coach + Notifications</h2>
            <ol>
              {interviewQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ol>
            <h3>Reminder AI</h3>
            <ul>
              {notifications.map((notification) => (
                <li key={notification}>{notification}</li>
              ))}
            </ul>
            <h3>Career Path AI</h3>
            <ul>
              {careerSuggestions.map((item) => (
                <li key={item.role}>{item.role} - {item.confidence}%</li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === "applications" && (
        <section className="layout-two">
          <article className="panel">
            <h2>Application Tracker AI</h2>
            <label>
              Company
              <input value={applicationCompany} onChange={(event) => setApplicationCompany(event.target.value)} />
            </label>
            <label>
              Role
              <input value={applicationRole} onChange={(event) => setApplicationRole(event.target.value)} />
            </label>
            <label>
              Status
              <select value={applicationStatus} onChange={(event) => setApplicationStatus(event.target.value as AppRecord["status"])}>
                <option value="saved">Saved</option>
                <option value="applied">Applied</option>
                <option value="interview">Interview</option>
                <option value="offer">Offer</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
            <label>
              Notes
              <textarea value={applicationNotes} onChange={(event) => setApplicationNotes(event.target.value)} rows={3} />
            </label>
            <button type="button" onClick={addApplication} disabled={Boolean(busyAction)}>Add Application</button>

            <h3>Applications</h3>
            <ul className="compact-list">
              {applications.map((item) => (
                <li key={item.id}><span>{item.company} - {item.role}</span><em>{item.status}</em></li>
              ))}
            </ul>
          </article>

          <article className="panel">
            <h2>Cover Letter + Download Ready</h2>
            <button type="button" onClick={runCoverLetter} disabled={!canUseResumeAndJob || Boolean(busyAction)}>Generate Cover Letter</button>
            {coverLetter ? <pre>{coverLetter}</pre> : <p>Generate a tailored cover letter for this job.</p>}

            <h3>Paraphrasing AI</h3>
            <textarea value={rewriteInput} onChange={(event) => setRewriteInput(event.target.value)} rows={4} />
            <button type="button" onClick={runParaphrase} disabled={Boolean(busyAction)}>Rewrite Bullet</button>
            {paraphrasedText && <blockquote>{paraphrasedText}</blockquote>}

            {ats && (
              <div className="note">
                <p><strong>ATS Score:</strong> {ats.atsScore}/100</p>
                <ul>{ats.warnings.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            )}
          </article>
        </section>
      )}
    </main>
  );
}
