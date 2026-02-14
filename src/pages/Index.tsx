import { Link } from 'react-router-dom';
import { 
  Shield, 
  Search, 
  Pill, 
  Activity, 
  Brain, 
  Database, 
  ArrowRight,
  CheckCircle
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';

const features = [
  {
    icon: Database,
    title: 'Clinical Database',
    description: 'Access to 56,000+ verified drug-drug interactions from clinical sources.',
  },
  {
    icon: Brain,
    title: 'AI-Powered Analysis',
    description: 'Advanced machine learning for predicting unknown interactions.',
  },
  {
    icon: Activity,
    title: 'Risk Assessment',
    description: 'Clear risk levels with detailed scientific explanations.',
  },
  {
    icon: Shield,
    title: 'Patient-Specific',
    description: 'Personalized recommendations based on patient factors.',
  },
];

const capabilities = [
  'Drug-Drug Interaction Detection',
  'Drug-Food Interaction Analysis',
  'Drug-Disease Contraindication Check',
  'Image-based Drug Recognition (OCR)',
  'Scientific Explanations & Alternatives',
  'Personalized Patient Analysis',
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="gradient-hero py-20">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <div className="icon-container-lg mx-auto mb-6">
              <Shield className="h-8 w-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
              Smart Drug Interaction
              <span className="text-primary block mt-2">Surveillance System</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Protect patient safety with AI-powered drug interaction detection. 
              Analyze drug-drug, drug-food, and drug-disease interactions instantly.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="h-12 px-8 gradient-primary text-primary-foreground hover:opacity-90">
                <Link to="/check">
                  <Search className="mr-2 h-5 w-5" />
                  Check Interactions
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-8">
                <Link to="/info">
                  <Pill className="mr-2 h-5 w-5" />
                  Browse Drug Database
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Intelligent Analysis</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Our system combines clinical databases with AI to provide comprehensive interaction analysis.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="healthcare-card p-6 text-center hover:shadow-elevated transition-shadow">
                  <div className="icon-container mx-auto mb-4">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="py-16 bg-muted/30">
        <div className="container">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-4">
                  Comprehensive Drug Safety
                </h2>
                <p className="text-muted-foreground mb-6">
                  Our system provides multiple layers of analysis to ensure complete coverage of potential interactions and contraindications.
                </p>
                <Button asChild>
                  <Link to="/check">
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>

              <div className="space-y-3">
                {capabilities.map((capability, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 healthcare-card">
                    <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                    <span className="text-foreground">{capability}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="container">
          <div className="healthcare-card-elevated p-8 md:p-12 text-center max-w-3xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              Ready to Check Drug Interactions?
            </h2>
            <p className="text-muted-foreground mb-6">
              Enter drug names or upload images to instantly analyze potential interactions and get safety recommendations.
            </p>
            <Button asChild size="lg" className="h-12 px-8 gradient-primary text-primary-foreground hover:opacity-90">
              <Link to="/check">
                <Search className="mr-2 h-5 w-5" />
                Start Checking Now
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="icon-container-sm">
                <Shield className="h-4 w-4" />
              </div>
              <span className="text-sm text-muted-foreground">
                Drug Interaction Surveillance System
              </span>
            </div>
            <p className="text-xs text-muted-foreground text-center md:text-right">
              For educational purposes only. Always consult a healthcare professional for medical advice.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
