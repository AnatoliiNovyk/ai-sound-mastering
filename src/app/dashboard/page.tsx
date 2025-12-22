"use client";

import { useState, useRef, useEffect } from 'react';
import { AnalysisView, type AnalysisResult } from '@/components/dashboard/analysis-view';
import { MasteringControls } from '@/components/dashboard/mastering-controls';
import { PlayerControls } from '@/components/dashboard/player-controls';
import { UploadCard } from '@/components/dashboard/upload-card';
import { useToast } from '@/hooks/use-toast';
import type { MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';
import { analyzeTrackAction } from '@/app/actions/analyze';
import { masterTrackAction } from '@/app/actions/master';
import { fileToDataUri } from '@/lib/file-utils';

export default function DashboardPage() {
  const [track, setTrack] = useState<File | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [audioDataUri, setAudioDataUri] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMastering, setIsMastering] = useState(false);
  const [masteredTrackUrl, setMasteredTrackUrl] = useState<string | null>(null);
  const [referenceTrackUrl, setReferenceTrackUrl] = useState<string | null>(null);
  const { toast } = useToast();
  
  const handleUpload = async (file: File) => {
    if (!file || file.size === 0) {
        toast({
            title: "Помилка",
            description: "Будь ласка, виберіть дійсний файл.",
            variant: "destructive",
        });
        return;
    }
    setTrack(file);
    const objectUrl = URL.createObjectURL(file);
    setTrackUrl(objectUrl);

    setIsLoading(true);
    setAnalysisResult(null);
    setMasteredTrackUrl(null); 
    setReferenceTrackUrl(null);

    try {
      const dataUri = await fileToDataUri(file);
      setAudioDataUri(dataUri);

      const result = await analyzeTrackAction({ audioDataUri: dataUri });
      
      setAnalysisResult({
        trackName: file.name,
        artistName: 'Unknown Artist',
        genre: result.genre,
        stats: {
          lufs: -12.5,
          dynamicRange: 8.2,
          peak: -1.1,
          stereoWidth: 92,
        }
      });
    } catch (error) {
       const errorMessage = error instanceof Error ? error.message : "Не вдалося проаналізувати трек.";
       console.error("Analysis error:", error);
       toast({
         title: "Помилка аналізу",
         description: errorMessage,
         variant: "destructive",
       });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMastering = async (preset: MasterTrackWithPresetsInput['preset']) => {
    if (!audioDataUri) {
        toast({ title: "Помилка", description: "Спочатку завантажте та проаналізуйте аудіофайл.", variant: "destructive" });
        return;
    }
    setIsMastering(true);
    setMasteredTrackUrl(null);
    
    toast({ title: "Мастеринг розпочато...", description: "Це може зайняти деякий час." });

    try {
        const result = await masterTrackAction({ audioDataUri, preset });
        setMasteredTrackUrl(result.masteredAudioDataUri);
        toast({ title: "Успіх!", description: "Трек успішно оброблено." });

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Не вдалося виконати мастеринг.";
        console.error("Mastering error:", error);
        toast({ title: "Помилка мастерингу", description: errorMessage, variant: "destructive" });
    } finally {
        setIsMastering(false);
    }
  };
  
  const handleReferenceUpload = (file: File) => {
    if (file && file.size > 0) {
        setReferenceTrackUrl(URL.createObjectURL(file));
        toast({ title: "Референс завантажено", description: file.name });
    }
  };


  if (!track) {
    return (
      <div className="flex items-center justify-center h-full">
          <div className="w-full max-w-2xl">
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold">Ласкаво просимо до AuraMaster</h1>
                <p className="text-muted-foreground">Почніть із завантаження треку для аналізу та мастерингу.</p>
            </div>
            <UploadCard onUpload={handleUpload} isLoading={isLoading}/>
          </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      <div className="xl:col-span-4">
        <MasteringControls 
          onMasterTrack={handleMastering} 
          isMastering={isMastering}
          onReferenceUpload={handleReferenceUpload}
        />
      </div>
      <div className="xl:col-span-8 space-y-8">
        <AnalysisView isLoading={isLoading} result={analysisResult} />
        <PlayerControls 
          trackName={track.name} 
          originalUrl={trackUrl}
          masteredUrl={masteredTrackUrl}
          referenceUrl={referenceTrackUrl}
        />
      </div>
    </div>
  );
}
