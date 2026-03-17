export interface MatchScoreRequest {
  resumeText: string;
  jobDescriptionText: string;
}

export interface MatchScoreResponse {
  fitScore: number;
  keywordCoverage: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendations: string[];
}

export interface ResumeTailorResponse {
  tailoredSummary: string;
  improvementAreas: string[];
  suggestions: string[];
}
