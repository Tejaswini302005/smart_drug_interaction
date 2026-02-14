// AI Service - Calls the edge function for AI-powered drug analysis

import { supabase } from '@/integrations/supabase/client';
import { InteractionType, InteractionResult, PatientFactors } from '@/types/drug';

export async function analyzeWithAI(
  interactionType: InteractionType,
  itemA: string,
  itemB: string,
  patientFactors: PatientFactors
): Promise<InteractionResult> {
  try {
    // Try local Python GNN backend first
    try {
      const response = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          interactionType,
          itemA,
          itemB,
          patientFactors,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.analysis) {
          console.log('Using GNN backend response');
          return {
            ...data.analysis,
            source: 'gnn-predicted',
          };
        }
      }
    } catch (localError) {
      console.warn('Local GNN backend not available, falling back to Supabase/AI', localError);
    }

    const { data, error } = await supabase.functions.invoke('analyze-drug-interaction', {
      body: {
        interactionType,
        itemA,
        itemB,
        patientFactors: {
          age: patientFactors.age,
          weight: patientFactors.weight,
          gender: patientFactors.gender,
          healthIssues: patientFactors.healthIssues,
          currentMedications: patientFactors.currentMedications,
          allergies: patientFactors.allergies,
        },
      },
    });

    if (error) {
      console.error('AI analysis error:', error);
      throw new Error(error.message || 'AI analysis failed');
    }

    if (!data?.success || !data?.analysis) {
      throw new Error(data?.error || 'Invalid response from AI');
    }

    const analysis = data.analysis;

    return {
      interactionType: analysis.interactionType,
      isHarmful: analysis.isHarmful,
      riskLevel: analysis.riskLevel,
      drugA: analysis.drugA,
      drugB: analysis.drugB,
      scientificReason: analysis.scientificReason,
      patientAnalysis: analysis.patientAnalysis,
      alternatives: analysis.alternatives || [],
      recommendations: analysis.recommendations || [],
      drugAInfo: analysis.drugAInfo,
      drugBInfo: analysis.drugBInfo,
      source: 'ai-generated',
      sideEffects: analysis.sideEffects || [],
    };
  } catch (error) {
    console.error('AI service error:', error);
    
    // Return a fallback response
    return {
      interactionType,
      isHarmful: false,
      riskLevel: 'None',
      drugA: itemA,
      drugB: itemB,
      scientificReason: `Unable to analyze interaction between ${itemA} and ${itemB} at this time. Please consult a healthcare professional for accurate information.`,
      patientAnalysis: 'AI analysis unavailable. Please consult with your healthcare provider for personalized advice.',
      alternatives: ['Consult healthcare provider'],
      recommendations: ['Speak with a pharmacist or doctor for reliable drug interaction information'],
      drugAInfo: `${itemA} - Please refer to official drug documentation.`,
      drugBInfo: `${itemB} - Please refer to official documentation.`,
      source: 'ai-generated',
    };
  }
}
