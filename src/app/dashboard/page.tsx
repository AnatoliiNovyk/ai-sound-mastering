"use client";

import { useState, useRef, useEffect } from 'react';
import { AnalysisView, type AnalysisResult } from '@/components/dashboard/analysis-view';
import { MasteringControls } from '@/components/dashboard/mastering-controls';
import { PlayerControls } from '@/components/dashboard/player-controls';
import { UploadCard } from '@/components/dashboard/upload-card';
import { useToast } from '@/hooks/use-toast';
import type { MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';

export default function DashboardPage() {
  const [track, setTrack] = useState<File | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMastering, setIsMastering] = useState(false);
  const [masteredTrackUrl, setMasteredTrackUrl] = useState<string | null>(null);
  const [referenceTrackUrl, setReferenceTrackUrl] = useState<string | null>(null);
  const { toast } = useToast();
  
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup interval on component unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  const handleUpload = async (file: File) => {
    if (!file || file.size === 0) {
      toast({
        title: 'Помилка',
        description: 'Будь ласка, виберіть дійсний файл.',
        variant: 'destructive',
      });
      return;
    }
    setTrack(file);
    const objectUrl = URL.createObjectURL(file);
    setTrackUrl(objectUrl);
    setAnalysisResult(null);
    setMasteredTrackUrl(null);
    setReferenceTrackUrl(null);
    setIsLoading(true);

    const formData = new FormData();
    formData.append('audioFile', file);

    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            let errorText = 'Не вдалося проаналізувати трек.';
            try {
                const errorJson = await response.json();
                errorText = errorJson.error || errorText;
            } catch (e) {
              // ignore if response is not json
            }
            throw new Error(errorText);
        }

        const result = await response.json();
  
      setAnalysisResult({
        trackName: file.name,
        artistName: 'Unknown Artist',
        genre: result.genre,
        stats: {
          lufs: -12.5,
          dynamicRange: 8.2,
          peak: -1.1,
          stereoWidth: 92,
        },
      });
    } catch (error) {
      console.error('Analysis error:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Не вдалося проаналізувати трек.';
      toast({
        title: 'Помилка аналізу',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMastering = async (preset: MasterTrackWithPresetsInput['preset']) => {
    if (!track) {
      toast({
        title: 'Помилка',
        description: 'Спочатку завантажте аудіофайл.',
        variant: 'destructive',
      });
      return;
    }
  
    setIsMastering(true);
    setMasteredTrackUrl(null);
    toast({
      title: 'Мастеринг розпочато...',
      description: 'Завдання відправлено на обробку.',
    });
  
    const formData = new FormData();
    formData.append('audioFile', track);
    formData.append('preset', preset);
  
    try {
      const response = await fetch('/api/master', {
        method: 'POST',
        body: formData,
      });
  
      if (!response.ok) {
        let errorText = 'Не вдалося запустити завдання мастерингу.';
        try {
          const errorJson = await response.json();
          errorText = errorJson.error || errorText;
        } catch (e) {
          // Ignore if response is not json
        }
        throw new Error(errorText);
      }
  
      const { jobId } = await response.json();
  
      // Start polling for the result
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusResponse = await fetch(`/api/master?jobId=${jobId}`);
          if (!statusResponse.ok) {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            setIsMastering(false);
            toast({
              title: 'Помилка перевірки статусу',
              description: 'Не вдалося отримати статус завдання.',
              variant: 'destructive',
            });
            return;
          }
  
          const result = await statusResponse.json();
  
          if (result.status === 'completed') {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            setMasteredTrackUrl(result.url);
            setIsMastering(false);
            toast({
              title: 'Успіх!',
              description: 'Трек успішно оброблено.',
            });
          } else if (result.status === 'failed') {
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            setIsMastering(false);
            toast({
              title: 'Помилка мастерингу',
              description: result.error || 'Невідома помилка під час обробки.',
              variant: 'destructive',
            });
          }
        } catch (pollError) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setIsMastering(false);
          console.error('Polling error:', pollError);
          toast({
            title: 'Помилка',
            description: 'Сталася помилка під час очікування результату.',
            variant: 'destructive',
          });
        }
      }, 3000);
    } catch (error) {
      setIsMastering(false);
      const errorMessage =
        error instanceof Error ? error.message : 'Не вдалося виконати мастеринг.';
      console.error('Mastering error:', error);
      toast({
        title: 'Помилка мастерингу',
        description: errorMessage,
        variant: 'destructive',
      });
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
