import { 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  Pill, 
  Lightbulb, 
  Shield,
  Database,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { InteractionResult, RiskLevel } from '@/types/drug';

interface InteractionResultsProps {
  result: InteractionResult;
}

function RiskBadge({ level }: { level: RiskLevel }) {
  const config = {
    Major: {
      className: 'bg-risk-high-light text-risk-high',
      icon: AlertTriangle,
      label: 'High Risk',
    },
    Moderate: {
      className: 'bg-risk-medium-light text-risk-medium',
      icon: AlertCircle,
      label: 'Medium Risk',
    },
    Minor: {
      className: 'bg-risk-low-light text-risk-low',
      icon: Info,
      label: 'Low Risk',
    },
    None: {
      className: 'bg-primary-light text-primary',
      icon: CheckCircle,
      label: 'No Risk',
    },
  };

  const { className, icon: Icon, label } = config[level];

  return (
    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-medium ${className}`}>
      <Icon className="h-4 w-4" />
      {label}
    </div>
  );
}

function ResultSection({ 
  title, 
  icon: Icon, 
  children, 
  variant = 'default' 
}: { 
  title: string; 
  icon: typeof Info; 
  children: React.ReactNode;
  variant?: 'default' | 'warning' | 'success';
}) {
  const bgColors = {
    default: 'bg-muted/50',
    warning: 'bg-risk-high-light',
    success: 'bg-risk-low-light',
  };

  return (
    <div className={`p-4 rounded-xl ${bgColors[variant]}`}>
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-5 w-5 text-primary" />
        <h4 className="font-semibold text-foreground">{title}</h4>
      </div>
      <div className="text-sm text-muted-foreground leading-relaxed">
        {children}
      </div>
    </div>
  );
}

export function InteractionResults({ result }: InteractionResultsProps) {
  const interactionTypeLabel = {
    'drug-drug': 'Drug-Drug Interaction',
    'drug-food': 'Drug-Food Interaction',
    'drug-disease': 'Drug-Disease Interaction',
  };

  return (
    <div className="healthcare-card-elevated p-6 space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">
            {interactionTypeLabel[result.interactionType]}
          </p>
          <h3 className="text-xl font-semibold text-foreground">
            {result.drugA} + {result.drugB}
          </h3>
        </div>
        <RiskBadge level={result.riskLevel} />
      </div>

      {/* Source Badge */}
      <div className="flex items-center gap-2">
        {result.source === 'dataset' ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-light text-primary text-xs font-medium rounded-full">
            <Database className="h-3 w-3" />
            From Clinical Database
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-accent text-accent-foreground text-xs font-medium rounded-full">
            <Sparkles className="h-3 w-3" />
            AI-Generated Analysis
          </div>
        )}
      </div>

      {/* Harmful Status */}
      <div className={`p-4 rounded-xl flex items-center gap-3 ${
        result.isHarmful ? 'bg-risk-high-light' : 'bg-risk-low-light'
      }`}>
        {result.isHarmful ? (
          <>
            <AlertTriangle className="h-6 w-6 text-risk-high" />
            <div>
              <p className="font-semibold text-risk-high">Potentially Harmful Interaction Detected</p>
              <p className="text-sm text-muted-foreground">Please review the details below and consult a healthcare provider.</p>
            </div>
          </>
        ) : (
          <>
            <CheckCircle className="h-6 w-6 text-risk-low" />
            <div>
              <p className="font-semibold text-risk-low">No Harmful Interaction Detected</p>
              <p className="text-sm text-muted-foreground">This combination appears safe based on available data.</p>
            </div>
          </>
        )}
      </div>

      {/* Scientific Reason */}
      <ResultSection title="Scientific Explanation" icon={Info}>
        {result.scientificReason}
      </ResultSection>

      {/* Patient Analysis */}
      <ResultSection title="Patient-Specific Analysis" icon={Shield}>
        {result.patientAnalysis}
      </ResultSection>

      {/* Drug Information */}
      <div className="grid md:grid-cols-2 gap-4">
        <ResultSection title={`About ${result.drugA}`} icon={Pill}>
          {result.drugAInfo}
        </ResultSection>
        <ResultSection title={`About ${result.drugB}`} icon={Pill}>
          {result.drugBInfo}
        </ResultSection>
      </div>

      {/* Side Effects */}
      {result.sideEffects && result.sideEffects.length > 0 && (
        <ResultSection title="Potential Side Effects" icon={AlertCircle}>
          <div className="flex flex-wrap gap-2 mt-2">
            {result.sideEffects.map((effect, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-card border border-border rounded-md text-xs"
              >
                {effect}
              </span>
            ))}
          </div>
        </ResultSection>
      )}

      {/* Recommendations */}
      <ResultSection 
        title="Recommendations" 
        icon={Lightbulb}
        variant={result.isHarmful ? 'warning' : 'default'}
      >
        <ul className="space-y-2 mt-2">
          {result.recommendations.map((rec, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
              {rec}
            </li>
          ))}
        </ul>
      </ResultSection>

      {/* Alternatives */}
      {result.alternatives.length > 0 && (
        <ResultSection title="Safer Alternatives" icon={CheckCircle} variant="success">
          <ul className="space-y-2 mt-2">
            {result.alternatives.map((alt, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-risk-low mt-2 flex-shrink-0" />
                {alt}
              </li>
            ))}
          </ul>
        </ResultSection>
      )}

      {/* Disclaimer */}
      <div className="p-4 bg-muted/30 rounded-xl border border-border">
        <p className="text-xs text-muted-foreground text-center">
          <strong>Disclaimer:</strong> This information is for educational purposes only and should not replace professional medical advice. 
          Always consult with a qualified healthcare provider before making any changes to your medication regimen.
        </p>
      </div>
    </div>
  );
}
