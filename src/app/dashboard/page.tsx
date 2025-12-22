
"use client";

import { useState } from 'react';
import { AnalysisView, type AnalysisResult } from '@/components/dashboard/analysis-view';
import { MasteringControls } from '@/components/dashboard/mastering-controls';
import { PlayerControls } from '@/components/dashboard/player-controls';
import { UploadCard } from '@/components/dashboard/upload-card';
import { analyzeTrackForGenre } from '@/ai/flows/analyze-track-for-genre';
import { masterTrackWithPresets, MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';
import { useToast } from '@/hooks/use-toast';

export default function DashboardPage() {
  const [track, setTrack] = useState<File | null>(null);
  const [audioDataUri, setAudioDataUri] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMastering, setIsMastering] = useState(false);
  const [masteredAudioUrl, setMasteredAudioUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const handleUpload = async (file: File) => {
    setTrack(file);
    setIsLoading(true);
    setAnalysisResult(null);
    setMasteredAudioUrl(null); // Reset previous mastering result

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const dataUri = reader.result as string;
        setAudioDataUri(dataUri);
        const result = await analyzeTrackForGenre({ audioDataUri: dataUri });
        setAnalysisResult({
          trackName: file.name,
          artistName: 'Unknown Artist',
          genre: result.genre,
          stats: { // Using mock stats for now as per the plan
            lufs: -12.5,
            dynamicRange: 8.2,
            peak: -1.1,
            stereoWidth: 92,
          }
        });
        setIsLoading(false);
      };
      reader.onerror = (error) => {
        console.error("FileReader error:", error);
        toast({
          title: "Помилка читання файлу",
          description: "Не вдалося обробити ваш аудіофайл.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Analysis error:", error);
      toast({
        title: "Помилка аналізу",
        description: "Не вдалося проаналізувати трек.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const handleMastering = async (preset: MasterTrackWithPresetsInput['preset']) => {
    if (!audioDataUri) {
        toast({ title: "Помилка", description: "Спочатку завантажте аудіофайл.", variant: "destructive" });
        return;
    }
    setIsMastering(true);
    try {
        const result = await masterTrackWithPresets({ audioDataUri, preset });
        setMasteredAudioUrl(result.masteredAudioUrl);
        toast({ title: "Успіх!", description: `Трек оброблено з пресетом ${preset}.` });
    } catch (error) {
        console.error("Mastering error:", error);
        toast({ title: "Помилка мастерингу", description: "Не вдалося обробити трек.", variant: "destructive" });
    } finally {
        setIsMastering(false);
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
          <UploadCard onUpload={handleUpload} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      <div className="xl:col-span-4">
        <MasteringControls onMasterTrack={handleMastering} isMastering={isMastering} />
      </div>
      <div className="xl:col-span-8 space-y-8">
        <AnalysisView isLoading={isLoading} result={analysisResult} />
        <PlayerControls 
          trackName={track.name} 
          originalUrl={audioDataUri}
          masteredUrl={masteredAudioUrl}
        />
      </div>
    </div>
  );
}
