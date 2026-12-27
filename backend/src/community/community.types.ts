export type ContributionStatus = 'pending' | 'approved' | 'rejected';

export interface PrismReviewScore {
  usefulnessScore?: number;
  isSafeAndPractical?: number;
}

export interface ExpertContribution {
  id: string;
  contributorName: string;
  yearsExperience: number;
  niche: string;
  equipmentType: string;
  brand: string;
  model: string;
  manufacturingYear?: string;
  languageCode: string;
  transcript: string;
  practicalObservations: string;
  recommendations: string;
  audioFilename?: string;
  status: ContributionStatus;
  rewardPoints: number;
  prismScore?: PrismReviewScore;
  embedding?: number[];
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface ContributorStats {
  contributorName: string;
  totalPoints: number;
  approvedCount: number;
  pendingCount: number;
}
