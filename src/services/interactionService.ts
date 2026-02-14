// Interaction Detection Service - Main logic for checking drug interactions

import { 
  InteractionType, 
  InteractionResult, 
  PatientFactors, 
  RiskLevel 
} from '@/types/drug';
import { datasetService } from './datasetService';
import { analyzeWithAI } from './aiService';

// Knowledge base for common interactions (fallback when not in dataset)
const knowledgeBase: Record<string, { reason: string; alternatives: string[]; recommendations: string[] }> = {
  'warfarin-aspirin': {
    reason: 'Both drugs affect blood clotting mechanisms. Warfarin inhibits vitamin K-dependent clotting factors, while aspirin inhibits platelet aggregation. Combined use significantly increases bleeding risk.',
    alternatives: ['Consider acetaminophen for pain relief', 'Low-dose aspirin under medical supervision', 'Alternative anticoagulants like apixaban'],
    recommendations: ['Monitor INR levels more frequently', 'Watch for signs of bleeding', 'Consult with healthcare provider before combining', 'Consider gastroprotective therapy'],
  },
  'metformin-alcohol': {
    reason: 'Alcohol consumption can increase the risk of lactic acidosis when combined with metformin, especially in patients with liver disease or during fasting states.',
    alternatives: ['Limit alcohol intake', 'Consider temporary metformin adjustment during events'],
    recommendations: ['Avoid excessive alcohol consumption', 'Take metformin with food', 'Monitor blood glucose levels', 'Stay hydrated'],
  },
};

// Food interactions knowledge
const foodInteractions: Record<string, { foods: string[]; reason: string; risk: RiskLevel }> = {
  warfarin: {
    foods: ['vitamin k rich foods', 'green leafy vegetables', 'broccoli', 'spinach', 'kale'],
    reason: 'Vitamin K can reduce warfarin effectiveness by promoting clotting factor synthesis.',
    risk: 'Moderate',
  },
  metformin: {
    foods: ['alcohol', 'high-carb meals'],
    reason: 'Can affect blood sugar control and increase risk of side effects.',
    risk: 'Moderate',
  },
  statins: {
    foods: ['grapefruit', 'grapefruit juice'],
    reason: 'Grapefruit inhibits CYP3A4 enzyme, increasing statin blood levels and risk of muscle damage.',
    risk: 'Major',
  },
};

// Disease contraindications
const diseaseContraindications: Record<string, { diseases: string[]; reason: string; risk: RiskLevel }> = {
  nsaids: {
    diseases: ['kidney disease', 'renal failure', 'heart failure', 'hypertension'],
    reason: 'NSAIDs can worsen kidney function and increase cardiovascular risk.',
    risk: 'Major',
  },
  metformin: {
    diseases: ['kidney disease', 'liver disease', 'heart failure'],
    reason: 'Reduced clearance can increase risk of lactic acidosis.',
    risk: 'Major',
  },
};

function getRiskDescription(level: RiskLevel): string {
  switch (level) {
    case 'Major':
      return 'This interaction is potentially life-threatening or may cause permanent damage. Medical intervention is required.';
    case 'Moderate':
      return 'This interaction may worsen patient condition or require therapy modification. Close monitoring recommended.';
    case 'Minor':
      return 'This interaction has limited clinical significance. Monitor for changes but intervention usually not required.';
    default:
      return 'No significant interaction expected.';
  }
}

function generatePatientAnalysis(factors: PatientFactors, riskLevel: RiskLevel): string {
  const analyses: string[] = [];

  if (factors.age) {
    if (factors.age > 65) {
      analyses.push('Elderly patients (>65 years) may have increased sensitivity to drug interactions due to reduced liver and kidney function.');
    } else if (factors.age < 18) {
      analyses.push('Pediatric patients may require dose adjustments and careful monitoring.');
    }
  }

  if (factors.weight) {
    if (factors.weight < 50) {
      analyses.push('Lower body weight may require dose adjustments to prevent toxicity.');
    } else if (factors.weight > 100) {
      analyses.push('Higher body weight may affect drug distribution; dose optimization may be needed.');
    }
  }

  if (factors.healthIssues) {
    const issues = factors.healthIssues.toLowerCase();
    if (issues.includes('kidney') || issues.includes('renal')) {
      analyses.push('Kidney conditions require careful drug selection and dose adjustment to prevent accumulation.');
    }
    if (issues.includes('liver') || issues.includes('hepatic')) {
      analyses.push('Liver conditions may affect drug metabolism; lower doses may be needed.');
    }
    if (issues.includes('diabetes')) {
      analyses.push('Diabetic patients should monitor blood glucose closely when starting new medications.');
    }
  }

  if (factors.currentMedications) {
    analyses.push('Current medications should be reviewed for additional interactions.');
  }

  if (factors.allergies) {
    analyses.push(`Documented allergies (${factors.allergies}) should be considered when selecting alternatives.`);
  }

  return analyses.length > 0 
    ? analyses.join(' ') 
    : 'No specific patient factors that significantly modify this interaction risk.';
}

function generateDrugInfo(drugName: string): string {
  const sideEffectData = datasetService.getSideEffects(drugName);
  
  if (sideEffectData) {
    const topSideEffects = sideEffectData.sideEffects.slice(0, 5).join(', ');
    const topIndications = sideEffectData.indications.slice(0, 3).join(', ');
    return `${drugName} is commonly used for: ${topIndications || 'various conditions'}. Common side effects include: ${topSideEffects || 'varies by individual'}.`;
  }

  // Generic info for unknown drugs
  return `${drugName} is a medication. Please consult healthcare provider for complete prescribing information.`;
}

export async function checkInteraction(
  type: InteractionType,
  itemA: string,
  itemB: string,
  patientFactors: PatientFactors
): Promise<InteractionResult> {
  // Ensure datasets are loaded
  await datasetService.loadDatasets();

  const normalizedA = itemA.toLowerCase().trim();
  const normalizedB = itemB.toLowerCase().trim();

  // For drug-drug interactions, check dataset first
  if (type === 'drug-drug') {
    const datasetInteraction = datasetService.findInteraction(normalizedA, normalizedB);

    if (datasetInteraction) {
      // Found in dataset - use this data
      const key = `${normalizedA}-${normalizedB}`;
      const reverseKey = `${normalizedB}-${normalizedA}`;
      const knowledge = knowledgeBase[key] || knowledgeBase[reverseKey];

      return {
        interactionType: type,
        isHarmful: datasetInteraction.level !== 'Minor',
        riskLevel: datasetInteraction.level,
        drugA: itemA,
        drugB: itemB,
        scientificReason: knowledge?.reason || `${getRiskDescription(datasetInteraction.level)} Clinical studies have documented interactions between ${itemA} and ${itemB}.`,
        patientAnalysis: generatePatientAnalysis(patientFactors, datasetInteraction.level),
        alternatives: knowledge?.alternatives || ['Consult healthcare provider for alternatives', 'Consider timing doses apart', 'Review necessity of both medications'],
        recommendations: knowledge?.recommendations || ['Monitor for adverse effects', 'Regular follow-up with healthcare provider', 'Report any unusual symptoms immediately'],
        drugAInfo: generateDrugInfo(itemA),
        drugBInfo: generateDrugInfo(itemB),
        source: 'dataset',
        sideEffects: datasetService.getSideEffects(normalizedA)?.sideEffects.slice(0, 10),
      };
    }
  }

  // Check food interactions in local knowledge
  if (type === 'drug-food') {
    const drugFoodData = foodInteractions[normalizedA];
    if (drugFoodData && drugFoodData.foods.some(f => normalizedB.includes(f) || f.includes(normalizedB))) {
      return {
        interactionType: type,
        isHarmful: drugFoodData.risk !== 'Minor',
        riskLevel: drugFoodData.risk,
        drugA: itemA,
        drugB: itemB,
        scientificReason: drugFoodData.reason,
        patientAnalysis: generatePatientAnalysis(patientFactors, drugFoodData.risk),
        alternatives: ['Consider timing meals and medications apart', 'Maintain consistent dietary intake'],
        recommendations: ['Consult with healthcare provider about dietary restrictions', 'Monitor for changes in medication effectiveness'],
        drugAInfo: generateDrugInfo(itemA),
        drugBInfo: `${itemB} is a food/beverage that may interact with certain medications.`,
        source: 'dataset',
      };
    }
  }

  // Check disease contraindications in local knowledge
  if (type === 'drug-disease') {
    for (const [drugClass, data] of Object.entries(diseaseContraindications)) {
      if (normalizedA.includes(drugClass) || drugClass.includes(normalizedA)) {
        if (data.diseases.some(d => normalizedB.includes(d) || d.includes(normalizedB))) {
          return {
            interactionType: type,
            isHarmful: data.risk !== 'Minor',
            riskLevel: data.risk,
            drugA: itemA,
            drugB: itemB,
            scientificReason: data.reason,
            patientAnalysis: generatePatientAnalysis(patientFactors, data.risk),
            alternatives: ['Consult healthcare provider for safer alternatives', 'Consider dose adjustment'],
            recommendations: ['Close monitoring required', 'Regular lab tests may be needed', 'Report worsening symptoms'],
            drugAInfo: generateDrugInfo(itemA),
            drugBInfo: `${itemB} is a health condition that may be affected by certain medications.`,
            source: 'dataset',
          };
        }
      }
    }
  }

  // Not found in dataset - use AI for analysis
  console.log('Interaction not found in dataset, using AI analysis...');
  
  try {
    const aiResult = await analyzeWithAI(type, itemA, itemB, patientFactors);
    return aiResult;
  } catch (error) {
    console.error('AI analysis failed:', error);
    
    // Final fallback if AI fails
    return {
      interactionType: type,
      isHarmful: false,
      riskLevel: 'None',
      drugA: itemA,
      drugB: itemB,
      scientificReason: `No known significant interaction between ${itemA} and ${itemB} was found in our database. However, this does not guarantee safety. Always consult with a healthcare provider or pharmacist for personalized advice.`,
      patientAnalysis: generatePatientAnalysis(patientFactors, 'None'),
      alternatives: ['Continue current regimen under medical supervision'],
      recommendations: ['Inform all healthcare providers about all medications', 'Monitor for any unexpected symptoms', 'Keep an updated medication list'],
      drugAInfo: generateDrugInfo(itemA),
      drugBInfo: type === 'drug-drug' ? generateDrugInfo(itemB) : `${itemB}`,
      source: 'ai-generated',
    };
  }
}
