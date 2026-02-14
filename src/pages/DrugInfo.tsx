import { useState, useEffect } from 'react';
import { Search, Pill, Activity, Database, Shield, Loader2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Input } from '@/components/ui/input';
import { datasetService } from '@/services/datasetService';
import { DrugSideEffect, DatasetStats } from '@/types/drug';

export default function DrugInfo() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const [selectedDrug, setSelectedDrug] = useState<DrugSideEffect | null>(null);
  const [stats, setStats] = useState<DatasetStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      await datasetService.loadDatasets();
      setStats(datasetService.getStats());
      setIsLoading(false);
    };
    loadData();
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.length >= 2) {
      const results = datasetService.searchDrugs(query);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  const handleSelectDrug = (drugName: string) => {
    const drugInfo = datasetService.getSideEffects(drugName);
    setSelectedDrug(drugInfo);
    setSearchQuery(drugName);
    setSearchResults([]);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading drug database...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-8">
        {/* Hero */}
        <div className="text-center mb-8">
          <div className="icon-container-lg mx-auto mb-4">
            <Pill className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Drug Information</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Search our database for detailed drug information, side effects, and indications
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mb-8">
            <div className="healthcare-card p-4 text-center">
              <Database className="h-6 w-6 mx-auto text-primary mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.totalDrugs.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Drugs</p>
            </div>
            <div className="healthcare-card p-4 text-center">
              <Activity className="h-6 w-6 mx-auto text-primary mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.totalInteractions.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Interactions</p>
            </div>
            <div className="healthcare-card p-4 text-center">
              <Shield className="h-6 w-6 mx-auto text-risk-high mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.majorInteractions.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Major Risks</p>
            </div>
            <div className="healthcare-card p-4 text-center">
              <Shield className="h-6 w-6 mx-auto text-risk-medium mb-2" />
              <p className="text-2xl font-bold text-foreground">{stats.moderateInteractions.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Moderate Risks</p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for a drug..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-12 h-14 text-lg healthcare-input"
            />

            {/* Search Results Dropdown */}
            {searchResults.length > 0 && (
              <div className="absolute z-10 w-full mt-2 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
                {searchResults.map((drug, index) => (
                  <button
                    key={index}
                    onClick={() => handleSelectDrug(drug)}
                    className="w-full px-4 py-3 text-left hover:bg-muted flex items-center gap-3 transition-colors"
                  >
                    <Pill className="h-4 w-4 text-primary" />
                    {drug}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Selected Drug Info */}
        {selectedDrug && (
          <div className="max-w-3xl mx-auto">
            <div className="healthcare-card-elevated p-6 space-y-6 animate-slide-up">
              <div className="flex items-center gap-3">
                <div className="icon-container">
                  <Pill className="h-5 w-5" />
                </div>
                <h2 className="text-2xl font-bold text-foreground capitalize">
                  {selectedDrug.drugName}
                </h2>
              </div>

              {/* Side Effects */}
              {selectedDrug.sideEffects.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Activity className="h-5 w-5 text-risk-medium" />
                    Known Side Effects
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedDrug.sideEffects.map((effect, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 bg-risk-medium-light text-risk-medium text-sm rounded-full"
                      >
                        {effect}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Indications */}
              {selectedDrug.indications.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    Medical Indications
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedDrug.indications.map((indication, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 bg-primary-light text-primary text-sm rounded-full"
                      >
                        {indication}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Disclaimer */}
              <div className="p-4 bg-muted/30 rounded-xl border border-border">
                <p className="text-xs text-muted-foreground text-center">
                  This information is sourced from clinical databases and is for educational purposes only.
                  Always consult a healthcare professional for medical advice.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!selectedDrug && searchQuery.length === 0 && (
          <div className="text-center py-12">
            <div className="w-20 h-20 rounded-2xl bg-muted mx-auto mb-4 flex items-center justify-center">
              <Search className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">Search for a Drug</h3>
            <p className="text-muted-foreground">
              Enter a drug name above to see detailed information
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
