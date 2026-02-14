import { Link2, Utensils, Stethoscope } from 'lucide-react';
import { InteractionType } from '@/types/drug';

interface InteractionTabsProps {
  activeTab: InteractionType;
  onTabChange: (tab: InteractionType) => void;
}

const tabs = [
  { id: 'drug-drug' as InteractionType, label: 'Drug-Drug', icon: Link2 },
  { id: 'drug-food' as InteractionType, label: 'Drug-Food', icon: Utensils },
  { id: 'drug-disease' as InteractionType, label: 'Drug-Disease', icon: Stethoscope },
];

export function InteractionTabs({ activeTab, onTabChange }: InteractionTabsProps) {
  return (
    <div className="flex bg-muted rounded-xl p-1.5">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive
                ? 'bg-card text-foreground shadow-md'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
