import { useState } from 'react';
import { Search, Loader2, Link2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { InteractionTabs } from '@/components/InteractionTabs';
import { DrugInputCard } from '@/components/DrugInputCard';
import { PatientFactorsForm } from '@/components/PatientFactorsForm';
import { InteractionResults } from '@/components/InteractionResults';
import { Button } from '@/components/ui/button';
import { InteractionType, PatientFactors, InteractionResult } from '@/types/drug';
import { checkInteraction } from '@/services/interactionService';

export default function CheckInteractions() {
  const [activeTab, setActiveTab] = useState<InteractionType>('drug-drug');
  const [itemA, setItemA] = useState('');
  const [itemB, setItemB] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<InteractionResult | null>(null);
  const [patientFactors, setPatientFactors] = useState<PatientFactors>({
    healthIssues: '',
    currentMedications: '',
    allergies: '',
  });

  const getLabels = () => {
    switch (activeTab) {
      case 'drug-drug':
        return {
          labelA: 'First Drug',
          labelB: 'Second Drug',
          placeholderA: 'e.g., Warfarin',
          placeholderB: 'e.g., Aspirin',
        };
      case 'drug-food':
        return {
          labelA: 'Drug Name',
          labelB: 'Food / Beverage',
          placeholderA: 'e.g., Warfarin',
          placeholderB: 'e.g., Grapefruit',
        };
      case 'drug-disease':
        return {
          labelA: 'Drug Name',
          labelB: 'Disease / Condition',
          placeholderA: 'e.g., Metformin',
          placeholderB: 'e.g., Kidney disease',
        };
    }
  };

  const labels = getLabels();

  const handleCheck = async () => {
    if (!itemA.trim() || !itemB.trim()) return;

    setIsLoading(true);
    setResult(null);

    try {
      const interactionResult = await checkInteraction(activeTab, itemA, itemB, patientFactors);
      setResult(interactionResult);
    } catch (error) {
      console.error('Error checking interaction:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabChange = (tab: InteractionType) => {
    setActiveTab(tab);
    setItemA('');
    setItemB('');
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-8">
        {/* Hero Section */}
        <div className="text-center mb-8">
          <div className="icon-container-lg mx-auto mb-4">
            <Search className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Interaction Checker</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Check potential interactions using GNN analysis and AI-powered insights
          </p>
        </div>

        {/* Interaction Type Tabs */}
        <div className="max-w-3xl mx-auto mb-6">
          <InteractionTabs activeTab={activeTab} onTabChange={handleTabChange} />
        </div>

        {/* Input Cards */}
        <div className="max-w-3xl mx-auto mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <DrugInputCard
              label={labels.labelA}
              placeholder={labels.placeholderA}
              value={itemA}
              onChange={setItemA}
              icon={Link2}
            />
            <DrugInputCard
              label={labels.labelB}
              placeholder={labels.placeholderB}
              value={itemB}
              onChange={setItemB}
              icon={Link2}
            />
          </div>
        </div>

        {/* Patient Factors */}
        <div className="max-w-3xl mx-auto mb-6">
          <PatientFactorsForm factors={patientFactors} onChange={setPatientFactors} />
        </div>

        {/* Check Button */}
        <div className="max-w-3xl mx-auto mb-8">
          <Button
            onClick={handleCheck}
            disabled={!itemA.trim() || !itemB.trim() || isLoading}
            className="w-full h-12 text-base font-medium gradient-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analyzing Interaction...
              </>
            ) : (
              <>
                <Search className="mr-2 h-5 w-5" />
                Check Interaction
              </>
            )}
          </Button>
        </div>

        {/* Results */}
        {result && (
          <div className="max-w-3xl mx-auto">
            <InteractionResults result={result} />
          </div>
        )}
      </main>
    </div>
  );
}
