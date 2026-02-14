import { useState } from 'react';
import { Info, Calendar, Scale, User, ChevronDown, ChevronUp, Heart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PatientFactors, Gender } from '@/types/drug';

interface PatientFactorsFormProps {
  factors: PatientFactors;
  onChange: (factors: PatientFactors) => void;
}

export function PatientFactorsForm({ factors, onChange }: PatientFactorsFormProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const updateFactor = <K extends keyof PatientFactors>(key: K, value: PatientFactors[K]) => {
    onChange({ ...factors, [key]: value });
  };

  return (
    <div className="healthcare-card overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-5 hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
            <Info className="h-5 w-5" />
          </div>
          <div className="text-left">
            <span className="font-medium text-foreground">Patient-Specific Analysis</span>
            <p className="text-sm text-muted-foreground">Add patient factors for personalized recommendations</p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground" />
        )}
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="px-5 pb-5 space-y-5 border-t border-border pt-5">
          {/* Section Header */}
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            <span className="font-medium text-foreground">Patient Factors</span>
          </div>

          {/* Age and Weight */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Age
              </label>
              <Input
                type="number"
                placeholder="Years"
                value={factors.age || ''}
                onChange={(e) => updateFactor('age', e.target.value ? parseInt(e.target.value) : undefined)}
                className="healthcare-input"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Scale className="h-4 w-4 text-muted-foreground" />
                Weight (kg)
              </label>
              <Input
                type="number"
                placeholder="Kilograms"
                value={factors.weight || ''}
                onChange={(e) => updateFactor('weight', e.target.value ? parseInt(e.target.value) : undefined)}
                className="healthcare-input"
              />
            </div>
          </div>

          {/* Gender */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <User className="h-4 w-4 text-muted-foreground" />
              Gender
            </label>
            <Select
              value={factors.gender || ''}
              onValueChange={(value: Gender) => updateFactor('gender', value)}
            >
              <SelectTrigger className="healthcare-input">
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other / Prefer not to say</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Health Issues */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Previous Health Issues</label>
            <Textarea
              placeholder="E.g., Diabetes, Hypertension, Kidney disease..."
              value={factors.healthIssues}
              onChange={(e) => updateFactor('healthIssues', e.target.value)}
              className="healthcare-input min-h-[80px] resize-none"
            />
          </div>

          {/* Current Medications */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Current Medications</label>
            <Textarea
              placeholder="List any current medications..."
              value={factors.currentMedications}
              onChange={(e) => updateFactor('currentMedications', e.target.value)}
              className="healthcare-input min-h-[60px] resize-none"
            />
          </div>

          {/* Allergies */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Allergies</label>
            <Input
              type="text"
              placeholder="Known drug allergies..."
              value={factors.allergies}
              onChange={(e) => updateFactor('allergies', e.target.value)}
              className="healthcare-input"
            />
          </div>
        </div>
      )}
    </div>
  );
}
