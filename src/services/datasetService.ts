// Dataset Service - Loads and processes CSV data in memory

import { DrugInteraction, DrugSideEffect, DatasetStats, RiskLevel } from '@/types/drug';

class DatasetService {
  private interactions: DrugInteraction[] = [];
  private sideEffects: Map<string, DrugSideEffect> = new Map();
  private drugNames: Set<string> = new Set();
  private isLoaded = false;
  private stats: DatasetStats = {
    totalInteractions: 0,
    totalDrugs: 0,
    totalSideEffects: 0,
    majorInteractions: 0,
    moderateInteractions: 0,
    minorInteractions: 0,
  };

  async loadDatasets(): Promise<void> {
    if (this.isLoaded) return;

    try {
      // Load drug interactions
      await this.loadInteractions();
      
      // Load side effects
      await this.loadSideEffects();

      this.isLoaded = true;
      console.log('Datasets loaded successfully:', this.stats);
    } catch (error) {
      console.error('Error loading datasets:', error);
      throw error;
    }
  }

  private async loadInteractions(): Promise<void> {
    try {
      const response = await fetch('/data/drug-interactions.csv');
      const text = await response.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      // Skip header
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 5) {
          const drugA = parts[1]?.trim();
          const drugB = parts[3]?.trim();
          const level = parts[4]?.trim() as RiskLevel;

          if (drugA && drugB && level) {
            this.interactions.push({
              id: `${parts[0]}-${parts[2]}`,
              drugA: drugA.toLowerCase(),
              drugB: drugB.toLowerCase(),
              level,
            });

            this.drugNames.add(drugA.toLowerCase());
            this.drugNames.add(drugB.toLowerCase());

            // Update stats
            if (level === 'Major') this.stats.majorInteractions++;
            else if (level === 'Moderate') this.stats.moderateInteractions++;
            else if (level === 'Minor') this.stats.minorInteractions++;
          }
        }
      }

      this.stats.totalInteractions = this.interactions.length;
      this.stats.totalDrugs = this.drugNames.size;
    } catch (error) {
      console.error('Error loading interactions:', error);
    }
  }

  private async loadSideEffects(): Promise<void> {
    try {
      const response = await fetch('/data/drug-side-effects.csv');
      const text = await response.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      // Skip header
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 4) {
          const drugName = parts[1]?.trim().toLowerCase();
          const sideEffects = parts[2]?.split(';').map(s => s.trim()).filter(Boolean) || [];
          const indications = parts[3]?.split(';').map(s => s.trim()).filter(Boolean) || [];

          if (drugName) {
            this.sideEffects.set(drugName, {
              drugName,
              sideEffects,
              indications,
            });
            this.stats.totalSideEffects += sideEffects.length;
          }
        }
      }
    } catch (error) {
      console.error('Error loading side effects:', error);
    }
  }

  findInteraction(drugA: string, drugB: string): DrugInteraction | null {
    const a = drugA.toLowerCase().trim();
    const b = drugB.toLowerCase().trim();

    const interaction = this.interactions.find(
      (i) =>
        (i.drugA === a && i.drugB === b) ||
        (i.drugA === b && i.drugB === a)
    );

    return interaction || null;
  }

  getSideEffects(drugName: string): DrugSideEffect | null {
    return this.sideEffects.get(drugName.toLowerCase().trim()) || null;
  }

  searchDrugs(query: string): string[] {
    const q = query.toLowerCase().trim();
    if (q.length < 2) return [];

    return Array.from(this.drugNames)
      .filter(name => name.includes(q))
      .slice(0, 10)
      .map(name => name.charAt(0).toUpperCase() + name.slice(1));
  }

  getAllDrugNames(): string[] {
    return Array.from(this.drugNames).map(
      name => name.charAt(0).toUpperCase() + name.slice(1)
    );
  }

  getStats(): DatasetStats {
    return { ...this.stats };
  }

  isDataLoaded(): boolean {
    return this.isLoaded;
  }
}

export const datasetService = new DatasetService();
