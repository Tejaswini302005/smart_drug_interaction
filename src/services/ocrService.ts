// OCR Service - Browser-based text extraction from drug images
// Uses Tesseract.js for client-side OCR

import { createWorker } from 'tesseract.js';

let worker: Tesseract.Worker | null = null;

async function getWorker(): Promise<Tesseract.Worker> {
  if (!worker) {
    worker = await createWorker('eng');
  }
  return worker;
}

export async function extractDrugNameFromImage(imageFile: File): Promise<string> {
  try {
    const ocrWorker = await getWorker();
    
    // Convert file to data URL
    const imageUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(imageFile);
    });

    // Perform OCR
    const { data: { text } } = await ocrWorker.recognize(imageUrl);

    // Extract potential drug name from OCR text
    const drugName = extractDrugName(text);
    
    return drugName;
  } catch (error) {
    console.error('OCR Error:', error);
    throw new Error('Failed to extract text from image');
  }
}

function extractDrugName(text: string): string {
  // Clean up the OCR text
  const cleanText = text
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Common drug name patterns
  const lines = cleanText.split(/[\n\r]+/);
  
  // Look for lines that might contain drug names
  // Usually the brand name is prominent (uppercase or larger)
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip very short or very long lines
    if (trimmed.length < 3 || trimmed.length > 50) continue;
    
    // Skip lines that are mostly numbers
    if (/^\d+$/.test(trimmed)) continue;
    
    // Skip common non-drug words
    const skipWords = ['tablets', 'capsules', 'mg', 'ml', 'oral', 'solution', 'suspension', 'for', 'use', 'only'];
    const lowerTrimmed = trimmed.toLowerCase();
    if (skipWords.some(word => lowerTrimmed === word)) continue;
    
    // Return first valid-looking drug name
    const words = trimmed.split(' ');
    const potentialName = words[0];
    
    if (potentialName && potentialName.length >= 3 && /^[a-zA-Z]/.test(potentialName)) {
      return potentialName.charAt(0).toUpperCase() + potentialName.slice(1).toLowerCase();
    }
  }

  // Fallback: return the first word that looks like a name
  const words = cleanText.split(' ').filter(w => w.length >= 3 && /^[a-zA-Z]/.test(w));
  if (words.length > 0) {
    return words[0].charAt(0).toUpperCase() + words[0].slice(1).toLowerCase();
  }

  return '';
}

export async function terminateOCR(): Promise<void> {
  if (worker) {
    await worker.terminate();
    worker = null;
  }
}
