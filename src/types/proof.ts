export type ProofVerdict = 'excellent' | 'good' | 'needs_improvement' | 'incorrect';

export type StepStatus = 'valid' | 'partial' | 'error';

export interface CriterionScore {
  name: string;
  score: number;
  maxScore: number;
  comment: string;
}

export interface ProofStepFeedback {
  stepNumber: number;
  excerpt: string;
  status: StepStatus;
  comment: string;
}

export interface ProofEvaluationResult {
  isValidMathImage: boolean;
  problemSummary: string;
  transcribedProof: string;
  totalScore: number;
  verdict: ProofVerdict;
  verdictLabel: string;
  overallComment: string;
  criteriaScores: CriterionScore[];
  stepByStepFeedback: ProofStepFeedback[];
  modelProof: string;
  nextSteps: string[];
}

export interface HistoryEntry {
  id: string;
  createdAt: string;
  imageName: string;
  thumbnailDataUrl: string;
  problemHint: string;
  result: ProofEvaluationResult;
}
