// Drug Interaction System Types

export type InteractionType = 'drug-drug' | 'drug-food' | 'drug-disease';

export type RiskLevel = 'Major' | 'Moderate' | 'Minor' | 'None';

export type Gender = 'male' | 'female' | 'other';

export interface DrugInput {
  name: string;
  imageFile?: File | null;
}

export interface PatientFactors {
  age?: number;
  weight?: number;
  gender?: Gender;
  healthIssues: string;
  currentMedications: string;
  allergies: string;
}

export interface DrugInteraction {
  id: string;
  drugA: string;
  drugB: string;
  level: RiskLevel;
}

export interface DrugSideEffect {
  drugName: string;
  sideEffects: string[];
  indications: string[];
}

export interface InteractionResult {
  interactionType: InteractionType;
  isHarmful: boolean;
  riskLevel: RiskLevel;
  drugA: string;
  drugB: string;
  scientificReason: string;
  patientAnalysis: string;
  alternatives: string[];
  recommendations: string[];
  drugAInfo: string;
  drugBInfo: string;
  source: 'dataset' | 'ai-generated';
  sideEffects?: string[];
}

export interface DatasetStats {
  totalInteractions: number;
  totalDrugs: number;
  totalSideEffects: number;
  majorInteractions: number;
  moderateInteractions: number;
  minorInteractions: number;
}
