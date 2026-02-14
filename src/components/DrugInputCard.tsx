import { useState, useRef, useCallback, useEffect } from 'react';
import { Link2, Type, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { extractDrugNameFromImage } from '@/services/ocrService';
import { datasetService } from '@/services/datasetService';

type InputMode = 'text' | 'image';

interface DrugInputCardProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  icon?: typeof Link2;
}

export function DrugInputCard({ label, placeholder, value, onChange, icon: Icon = Link2 }: DrugInputCardProps) {
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [isProcessing, setIsProcessing] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleModeChange = (mode: InputMode) => {
    setInputMode(mode);
    if (mode === 'text') {
      setImagePreview(null);
    }
  };

  const handleImageUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Extract drug name
    setIsProcessing(true);
    try {
      const extractedName = await extractDrugNameFromImage(file);
      if (extractedName) {
        onChange(extractedName);
      }
    } catch (error) {
      console.error('Error extracting drug name:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [onChange]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    // Search for suggestions
    if (newValue.length >= 2) {
      const matches = datasetService.searchDrugs(newValue);
      setSuggestions(matches);
      setShowSuggestions(matches.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    onChange(suggestion);
    setShowSuggestions(false);
  };

  const clearImage = () => {
    setImagePreview(null);
    onChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="healthcare-card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="icon-container-sm">
          <Icon className="h-4 w-4" />
        </div>
        <span className="font-medium text-foreground">{label}</span>
      </div>

      {/* Mode Toggle */}
      <div className="flex bg-muted rounded-lg p-1">
        <button
          onClick={() => handleModeChange('text')}
          className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
            inputMode === 'text'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Type className="h-4 w-4" />
          Type Name
        </button>
        <button
          onClick={() => handleModeChange('image')}
          className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
            inputMode === 'image'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          Upload Image
        </button>
      </div>

      {/* Input Area */}
      {inputMode === 'text' ? (
        <div className="relative" ref={inputRef}>
          <Input
            type="text"
            value={value}
            onChange={handleTextChange}
            placeholder={placeholder}
            className="healthcare-input"
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          />
          
          {/* Autocomplete Suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg overflow-hidden">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {imagePreview ? (
            <div className="relative">
              <img
                src={imagePreview}
                alt="Drug image"
                className="w-full h-32 object-cover rounded-lg border border-border"
              />
              <button
                onClick={clearImage}
                className="absolute top-2 right-2 p-1 bg-card/90 rounded-full hover:bg-card"
              >
                <X className="h-4 w-4" />
              </button>
              {isProcessing && (
                <div className="absolute inset-0 flex items-center justify-center bg-card/80 rounded-lg">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="ml-2 text-sm">Extracting text...</span>
                </div>
              )}
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary hover:bg-primary-light transition-colors"
            >
              <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">Click to upload drug image</p>
              <p className="text-xs text-muted-foreground mt-1">JPG, PNG up to 5MB</p>
            </div>
          )}
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {value && (
            <div className="flex items-center gap-2 p-2 bg-primary-light rounded-lg">
              <span className="text-sm text-muted-foreground">Detected:</span>
              <span className="font-medium text-foreground">{value}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
