'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, FileText, Loader2, AlertCircle, Key, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { extractTextFromPDF } from '@/lib/pdf-parser';
import { extractBiomarkersWithAI } from '@/lib/ai-extractor';
import { normalizeBiomarkerName } from '@/lib/biomarker-dictionary';
import { addStudy, addBiomarkers, getApiKey, saveApiKey, clearApiKey } from '@/lib/supabase/db';

interface PDFUploaderProps {
  onUploadComplete?: (studyId: string) => void;
}

export function PDFUploader({ onUploadComplete }: PDFUploaderProps) {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');

  // API Key state
  const [apiKey, setApiKey] = useState<string>('');
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  useEffect(() => {
    const loadApiKey = async () => {
      try {
        const savedKey = await getApiKey();
        if (savedKey) {
          setApiKey(savedKey);
          setHasApiKey(true);
        } else {
          setHasApiKey(false);
        }
      } catch {
        setHasApiKey(false);
      }
    };
    loadApiKey();
  }, []);

  const handleSaveApiKey = async () => {
    if (apiKey.trim()) {
      try {
        await saveApiKey(apiKey.trim());
        setHasApiKey(true);
        setShowApiKeyInput(false);
      } catch {
        setError('Error al guardar la API key');
      }
    }
  };

  const handleClearApiKey = async () => {
    try {
      await clearApiKey();
      setApiKey('');
      setHasApiKey(false);
    } catch {
      // Ignore errors
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = async (file: File) => {
    const currentApiKey = await getApiKey();
    if (!currentApiKey) {
      setShowApiKeyInput(true);
      return;
    }

    setIsProcessing(true);
    setError(null);
    setFileName(file.name);

    try {
      setProgress('Extrayendo texto del PDF...');
      const rawText = await extractTextFromPDF(file);

      setProgress('Analizando con IA...');
      const result = await extractBiomarkersWithAI(rawText, currentApiKey);

      if (!result.biomarkers || result.biomarkers.length === 0) {
        setError('No se pudieron detectar biomarcadores en el PDF.');
        setIsProcessing(false);
        return;
      }

      // Parsear la fecha
      let studyDate = new Date();
      if (result.studyDate) {
        const parsed = new Date(result.studyDate);
        if (!isNaN(parsed.getTime())) {
          studyDate = parsed;
        }
      }

      setProgress(`Se detectaron ${result.biomarkers.length} biomarcadores. Guardando...`);

      // Crear el estudio
      const studyId = await addStudy({
        studyDate,
        fileName: file.name,
      });

      // Agregar biomarcadores
      await addBiomarkers(
        result.biomarkers.map((b) => ({
          studyId,
          name: b.name,
          normalizedName: normalizeBiomarkerName(b.name),
          value: b.value,
          unit: b.unit || '',
          refMin: b.refMin,
          refMax: b.refMax,
        }))
      );

      setProgress('Completado');

      if (onUploadComplete) {
        onUploadComplete(studyId);
      } else {
        router.push(`/study/${studyId}`);
      }
    } catch (e) {
      console.error('Error processing PDF:', e);
      const errorMsg = e instanceof Error ? e.message : 'Error desconocido';

      if (errorMsg.includes('401') || errorMsg.includes('invalid_api_key')) {
        setError('API key inválida. Por favor, verificá tu clave de OpenAI.');
        await handleClearApiKey();
      } else if (errorMsg.includes('429')) {
        setError('Límite de API excedido. Esperá un momento e intentá de nuevo.');
      } else {
        setError(`Error: ${errorMsg}`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setError(null);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile?.type === 'application/pdf') {
      processFile(droppedFile);
    } else {
      setError('Solo se aceptan archivos PDF');
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const selectedFile = e.target.files?.[0];
    if (selectedFile?.type === 'application/pdf') {
      processFile(selectedFile);
    } else if (selectedFile) {
      setError('Solo se aceptan archivos PDF');
    }
  }, []);

  const reset = () => {
    setError(null);
    setProgress('');
    setFileName('');
    setIsProcessing(false);
  };

  // Loading state
  if (hasApiKey === null) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // API Key Input Screen
  if (showApiKeyInput || !hasApiKey) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="text-center mb-6">
            <Key className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              Configurar OpenAI API Key
            </h3>
            <p className="text-sm text-slate-500">
              Para extraer los datos del PDF con IA, necesitás una API key de OpenAI.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Input
                type="password"
                placeholder="sk-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="font-mono"
              />
              <p className="text-xs text-slate-400 mt-2">
                Obtené tu API key en{' '}
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  platform.openai.com/api-keys
                </a>
              </p>
            </div>

            <Button
              onClick={handleSaveApiKey}
              disabled={!apiKey.trim()}
              className="w-full"
            >
              Guardar y continuar
            </Button>

            {showApiKeyInput && hasApiKey !== false && (
              <Button
                variant="ghost"
                onClick={() => setShowApiKeyInput(false)}
                className="w-full"
              >
                Cancelar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        {/* API Key indicator */}
        <div className="flex items-center justify-end mb-4 -mt-2">
          <button
            onClick={handleClearApiKey}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600"
          >
            <Key className="w-3 h-3" />
            <span>API configurada</span>
            <X className="w-3 h-3" />
          </button>
        </div>

        {!isProcessing && !error ? (
          // Drop zone
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
              transition-all duration-200
              ${
                isDragging
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }
            `}
          >
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              className="hidden"
              id="pdf-upload"
            />
            <label htmlFor="pdf-upload" className="cursor-pointer">
              <Upload
                className={`w-12 h-12 mx-auto mb-4 ${
                  isDragging ? 'text-blue-500' : 'text-slate-400'
                }`}
              />
              <p className="text-lg font-medium text-slate-700 mb-1">
                Arrastra tu análisis aquí
              </p>
              <p className="text-sm text-slate-500">
                o haz click para seleccionar un archivo PDF
              </p>
            </label>
          </div>
        ) : isProcessing ? (
          // Processing
          <div className="text-center py-8">
            <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-500 animate-spin" />
            <p className="font-medium text-slate-800 mb-1">{fileName}</p>
            <p className="text-sm text-slate-600">{progress}</p>
          </div>
        ) : error ? (
          // Error state
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
              <FileText className="w-10 h-10 text-slate-400" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 truncate">{fileName}</p>
              </div>
            </div>

            <div className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>

            <Button variant="outline" onClick={reset} className="w-full">
              Intentar con otro archivo
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
