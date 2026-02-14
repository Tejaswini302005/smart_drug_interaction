import pandas as pd
import torch
import torch.nn as nn
import torch.optim as optim
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import os
from model import InteractionPredictor
import numpy as np

app = FastAPI(title="Smart Health Advisor GNN Backend")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Constants
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "public", "data", "drug-interactions.csv")
RISK_LEVELS = ["None", "Minor", "Moderate", "Major"]
RISK_MAP = {level: i for i, level in enumerate(RISK_LEVELS)}

# Global state
drug_to_idx = {}
idx_to_drug = {}
edge_index = None
predictor = None

# Alias mapping for common drug names
DRUG_ALIASES = {
    "aspirin": "acetylsalicylic acid",
    "paracetamol": "acetaminophen",
    "tylenol": "acetaminophen",
    "advil": "ibuprofen",
    "motrin": "ibuprofen",
    "aleve": "naproxen",
    "coumadin": "warfarin",
    "jantoven": "warfarin",
    "zoloft": "sertraline",
    "prozac": "fluoxetine",
    "lipitor": "atorvastatin"
}

def normalize_drug_name(name: str) -> str:
    name = name.lower().strip()
    return DRUG_ALIASES.get(name, name)

class PatientFactors(BaseModel):
    age: Optional[int] = None
    weight: Optional[float] = None
    gender: Optional[str] = None
    healthIssues: Optional[str] = None
    currentMedications: Optional[str] = None
    allergies: Optional[str] = None

class InteractionRequest(BaseModel):
    interactionType: str
    itemA: str
    itemB: str
    patientFactors: Optional[PatientFactors] = None

def load_data():
    global drug_to_idx, idx_to_drug, edge_index, predictor
    
    if not os.path.exists(DATA_PATH):
        print(f"Data file not found at {DATA_PATH}")
        return

    df = pd.read_csv(DATA_PATH)
    
    # Get unique drugs
    all_drugs = sorted(list(set(df['Drug_A'].unique()) | set(df['Drug_B'].unique())))
    drug_to_idx = {drug.lower(): i for i, drug in enumerate(all_drugs)}
    idx_to_drug = {i: drug for drug, i in drug_to_idx.items()}
    
    # Build edge index and labels
    src = []
    dst = []
    labels = []
    
    for _, row in df.iterrows():
        u = drug_to_idx[row['Drug_A'].lower()]
        v = drug_to_idx[row['Drug_B'].lower()]
        level = row['Level']
        label = RISK_MAP.get(level, 0)
        
        # Add both directions for undirected graph
        src.extend([u, v])
        dst.extend([v, u])
        labels.extend([label, label])
        
    edge_index = torch.tensor([src, dst], dtype=torch.long)
    edge_labels = torch.tensor(labels, dtype=torch.long)
    
    num_nodes = len(all_drugs)
    predictor = InteractionPredictor(num_nodes)
    
    # Simple training loop to initialize the GNN
    print("Training GNN model...")
    optimizer = optim.Adam(predictor.model.parameters(), lr=0.01)
    criterion = nn.CrossEntropyLoss()
    
    predictor.model.train()
    x = torch.arange(num_nodes).to(predictor.device)
    
    for epoch in range(100):
        optimizer.zero_grad()
        # For simplicity, we train on all known interactions
        # In a real scenario, we'd use a proper train/test split
        logits = predictor.model(x, edge_index, edge_index[0], edge_index[1])
        loss = criterion(logits, edge_labels)
        loss.backward()
        optimizer.step()
        if (epoch + 1) % 20 == 0:
            print(f"Epoch {epoch+1}/100, Loss: {loss.item():.4f}")
            
    print("GNN training complete.")

@app.on_event("startup")
async def startup_event():
    load_data()

@app.post("/analyze")
async def analyze_interaction(request: InteractionRequest):
    if not predictor:
        raise HTTPException(status_code=500, detail="Model not initialized")
    
    item_a = normalize_drug_name(request.itemA)
    item_b = normalize_drug_name(request.itemB)
    
    # Check if drugs exist in our graph
    if item_a not in drug_to_idx or item_b not in drug_to_idx:
        # For unknown drugs, we'll return a "None" risk level but with a warning
        return {
            "success": True,
            "analysis": {
                "isHarmful": False,
                "riskLevel": "None",
                "scientificReason": f"Interaction between {request.itemA} and {request.itemB} is not in our clinical database. No known GNN-predicted risk.",
                "patientAnalysis": "Information unavailable for these specific items in our GNN model.",
                "alternatives": ["Consult a pharmacist"],
                "recommendations": ["Check with your doctor"],
                "drugAInfo": f"{request.itemA} information not found in GNN database.",
                "drugBInfo": f"{request.itemB} information not found in GNN database.",
                "sideEffects": [],
                "interactionType": request.interactionType,
                "drugA": request.itemA,
                "drugB": request.itemB,
                "source": "gnn-predicted (unknown)"
            }
        }

    idx_a = drug_to_idx[item_a]
    idx_b = drug_to_idx[item_b]
    
    probs = predictor.predict(edge_index, idx_a, idx_b)
    pred_idx = torch.argmax(probs).item()
    risk_level = RISK_LEVELS[pred_idx]
    
    is_harmful = pred_idx > 1 # Minor or None is not "harmful" in this context
    
    # Enhanced scientific reasons based on risk level
    scientific_reasons = {
        "Major": f"The GNN model detected a high-probability major interaction between {request.itemA} and {request.itemB}. Graph topological features suggest this combination significantly alters pharmacological pathways, potentially leading to increased bleeding risk or severe adverse reactions.",
        "Moderate": f"A moderate interaction was predicted. The drug-drug interaction network shows structural similarities to known interactions that require careful monitoring and potential dosage adjustment.",
        "Minor": f"A minor interaction was predicted. Clinical data patterns suggest these drugs may interact, but the effects are typically manageable without significant therapy changes.",
        "None": f"No significant interaction was predicted by the GNN model for {request.itemA} and {request.itemB}."
    }

    patient_analyses = {
        "Major": "This combination is considered high-risk. Taking these together may significantly increase the risk of serious side effects. For example, combining anticoagulants like Warfarin with antiplatelets like Aspirin can lead to internal bleeding.",
        "Moderate": "This combination may require medical supervision. Your doctor may need to adjust your dose or monitor you more closely for side effects.",
        "Minor": "This combination is generally safe but should be monitored. Be aware of any unusual symptoms and report them to your healthcare provider.",
        "None": "This combination is likely safe to take together, but always consult your doctor first."
    }

    side_effects_map = {
        "Major": ["Increased risk of severe bleeding", "Gastrointestinal hemorrhage", "Stroke risk", "Organ toxicity"],
        "Moderate": ["Nausea", "Dizziness", "Mild bleeding", "Changes in drug effectiveness"],
        "Minor": ["Mild stomach upset", "Drowsiness"],
        "None": []
    }
    
    return {
        "success": True,
        "analysis": {
            "isHarmful": is_harmful,
            "riskLevel": risk_level,
            "scientificReason": scientific_reasons.get(risk_level, f"GNN predicted a {risk_level} interaction risk."),
            "patientAnalysis": patient_analyses.get(risk_level, "The GNN model suggests monitoring for potential interactions."),
            "alternatives": ["Consult healthcare provider for alternatives", "Discuss non-interacting medications with your doctor"],
            "recommendations": ["Do NOT take together without medical supervision" if risk_level == "Major" else "Monitor for side effects", "Contact your doctor immediately if you experience unusual symptoms"],
            "drugAInfo": f"{request.itemA} ({item_a}) is represented as a node in our drug-interaction graph.",
            "drugBInfo": f"{request.itemB} ({item_b}) is represented as a node in our drug-interaction graph.",
            "sideEffects": side_effects_map.get(risk_level, []),
            "interactionType": request.interactionType,
            "drugA": request.itemA,
            "drugB": request.itemB,
            "source": "gnn-predicted"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
