import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface DrugAnalysisRequest {
  interactionType: "drug-drug" | "drug-food" | "drug-disease";
  itemA: string;
  itemB: string;
  patientFactors?: {
    age?: number;
    weight?: number;
    gender?: string;
    healthIssues?: string;
    currentMedications?: string;
    allergies?: string;
  };
}

const SYSTEM_PROMPT = `You are a clinical pharmacology expert AI assistant specializing in drug interactions, contraindications, and patient safety. Your role is to analyze potential interactions between drugs, foods, and diseases.

When analyzing an interaction, you MUST respond with a JSON object in this exact format:
{
  "isHarmful": boolean,
  "riskLevel": "Major" | "Moderate" | "Minor" | "None",
  "scientificReason": "Detailed explanation of the interaction mechanism",
  "patientAnalysis": "Analysis considering the specific patient factors provided",
  "alternatives": ["Alternative 1", "Alternative 2", "Alternative 3"],
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"],
  "drugAInfo": "General information about the first drug/item",
  "drugBInfo": "General information about the second drug/item",
  "sideEffects": ["Potential side effect 1", "Potential side effect 2", ...]
}

Guidelines:
1. Be conservative with safety - when uncertain, lean toward caution
2. Always provide scientific reasoning based on pharmacological principles
3. Consider patient-specific factors like age, weight, and existing conditions
4. Provide practical, actionable recommendations
5. Include safer alternatives when interactions are harmful
6. Never provide medical advice - always recommend consulting healthcare providers
7. Use professional medical terminology but explain in accessible language

Risk Level Guidelines:
- Major: Life-threatening or causing permanent damage; requires immediate medical attention
- Moderate: May worsen patient condition or require therapy modification; monitoring needed
- Minor: Limited clinical significance; usually no intervention needed
- None: No known significant interaction`;

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: DrugAnalysisRequest = await req.json();
    const { interactionType, itemA, itemB, patientFactors } = body;

    if (!itemA || !itemB) {
      return new Response(
        JSON.stringify({ error: "Both items are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build the user prompt
    const interactionLabel = {
      "drug-drug": "Drug-Drug",
      "drug-food": "Drug-Food",
      "drug-disease": "Drug-Disease",
    }[interactionType] || "Drug";

    let userPrompt = `Analyze the ${interactionLabel} interaction between:
- First item: ${itemA}
- Second item: ${itemB}

Interaction Type: ${interactionType}`;

    if (patientFactors) {
      userPrompt += `\n\nPatient Factors:`;
      if (patientFactors.age) userPrompt += `\n- Age: ${patientFactors.age} years`;
      if (patientFactors.weight) userPrompt += `\n- Weight: ${patientFactors.weight} kg`;
      if (patientFactors.gender) userPrompt += `\n- Gender: ${patientFactors.gender}`;
      if (patientFactors.healthIssues) userPrompt += `\n- Health Issues: ${patientFactors.healthIssues}`;
      if (patientFactors.currentMedications) userPrompt += `\n- Current Medications: ${patientFactors.currentMedications}`;
      if (patientFactors.allergies) userPrompt += `\n- Known Allergies: ${patientFactors.allergies}`;
    }

    userPrompt += `\n\nProvide your analysis in the exact JSON format specified. Be thorough but concise.`;

    console.log("Calling Lovable AI Gateway for drug analysis...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3, // Lower temperature for more consistent medical info
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: "AI analysis failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      console.error("No content in AI response");
      return new Response(
        JSON.stringify({ error: "Invalid AI response" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse the JSON response from the AI
    let analysisResult;
    try {
      // Extract JSON from the response (handle potential markdown code blocks)
      let jsonStr = content;
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1];
      }
      analysisResult = JSON.parse(jsonStr.trim());
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError, content);
      // Return a fallback response
      analysisResult = {
        isHarmful: false,
        riskLevel: "None",
        scientificReason: content,
        patientAnalysis: "Unable to perform detailed patient analysis. Please consult a healthcare provider.",
        alternatives: ["Consult healthcare provider for alternatives"],
        recommendations: ["Speak with a pharmacist or doctor for personalized advice"],
        drugAInfo: `${itemA} - Please consult drug reference materials for complete information.`,
        drugBInfo: `${itemB} - Please consult drug reference materials for complete information.`,
        sideEffects: [],
      };
    }

    console.log("AI analysis completed successfully");

    return new Response(
      JSON.stringify({
        success: true,
        analysis: {
          ...analysisResult,
          interactionType,
          drugA: itemA,
          drugB: itemB,
          source: "ai-generated",
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Drug analysis error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
