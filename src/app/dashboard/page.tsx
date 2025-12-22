"use client";

import { useState, useRef, useEffect } from 'react';
import { AnalysisView, type AnalysisResult } from '@/components/dashboard/analysis-view';
import { MasteringControls } from '@/components/dashboard/mastering-controls';
import { PlayerControls } from '@/components/dashboard/player-controls';
import { UploadCard } from '@/components/dashboard/upload-card';
import { useToast } from '@/hooks/use-toast';
import type { MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';
import { analyzeTrackAction } from '@/app/actions/analyze';

export default function DashboardPage() {
  const [track, setTrack] = useState<File | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMastering, setIsMastering] = useState(false);
  const [masteredTrackUrl, setMasteredTrackUrl] = useState<string | null>(null);
  const [referenceTrackUrl, setReferenceTrackUrl] = useState<string | null>(null);
  const { toast } = useToast();
  
  const uploadFormRef = useRef<HTMLFormElement>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);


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

    const formData = new FormData();
    formData.append('track', file);

    try {
      const result = await analyzeTrackAction(formData);
      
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
       setTrack(null);
       setTrackUrl(null);
    } finally {
      setIsLoading(false);
      if(uploadFormRef.current) {
        uploadFormRef.current.reset();
      }
    }
  };

  const pollJobStatus = async (jobId: string) => {
    try {
        const response = await fetch(`/api/master?jobId=${jobId}`);
        if (!response.ok) {
            // Stop polling on server error, but don't show a toast for every poll attempt
            console.error(`Polling failed: ${response.statusText}`);
            return;
        }

        const data = await response.json();

        if (data.status === 'completed') {
            setIsMastering(false);
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
            setMasteredTrackUrl(data.result.masteredAudioDataUri);
            toast({ title: "Успіх!", description: "Трек успішно оброблено." });
        } else if (data.status === 'failed') {
            setIsMastering(false);
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
            toast({ title: "Помилка мастерингу", description: data.error || "Невідома помилка під час обробки.", variant: "destructive" });
        }
        // If status is 'processing', do nothing and let the interval poll again.
    } catch (error) {
        console.error("Error polling job status:", error);
        // Don't show toast here to avoid spamming on network issues
    }
  };


  const handleMastering = async (preset: MasterTrackWithPresetsInput['preset']) => {
    if (!track) {
        toast({ title: "Помилка", description: "Спочатку завантажте аудіофайл.", variant: "destructive" });
        return;
    }
    setIsMastering(true);
    setMasteredTrackUrl(null);
    

    const formData = new FormData();
    formData.append('track', track);
    formData.append('preset', preset);

    try {
        const response = await fetch('/api/master', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
             let errorText = `Server error: ${response.statusText}`;
            try {
                const errorJson = await response.json();
                errorText = errorJson.error || errorText;
            } catch (e) {
                // Not a JSON response
            }
            throw new Error(errorText);
        }

        const { jobId } = await response.json();
        toast({ title: "Завдання в черзі", description: `Мастеринг розпочато. Ваш ID завдання: ${jobId}` });
        
        // Start polling
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
        }
        pollingIntervalRef.current = setInterval(() => {
            pollJobStatus(jobId);
        }, 3000);

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Не вдалося запустити завдання на мастеринг.";
        console.error("Mastering start error:", error);
        toast({ title: "Помилка запуску", description: errorMessage, variant: "destructive" });
        setIsMastering(false);
    }
  };

  useEffect(() => {
    // Cleanup polling on component unmount
    return () => {
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
        }
    };
  }, []);

  const handleReferenceUpload = (file: File) => {
    if (file && file.size > 0) {
        setReferenceTrackUrl(URL.createObjectURL(file));
        toast({ title: "Референс завантажено", description: file.name });
    }
  };


  if (!track) {
    return (
      <div className="flex items-center justify-center h-full">
        <form ref={uploadFormRef} className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold">Ласкаво просимо до AuraMaster</h1>
            <p className="text-muted-foreground">Почніть із завантаження треку для аналізу та мастерингу.</p>
          </div>
          <UploadCard onUpload={handleUpload} isLoading={isLoading}/>
        </form>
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
