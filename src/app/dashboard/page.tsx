"use client";

import { useState, useEffect, useRef } from 'react';
import { AnalysisView, type AnalysisResult } from '@/components/dashboard/analysis-view';
import { MasteringControls } from '@/components/dashboard/mastering-controls';
import { PlayerControls } from '@/components/dashboard/player-controls';
import { UploadCard } from '@/components/dashboard/upload-card';
import { useToast } from '@/hooks/use-toast';
import type { MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';

type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

interface Job {
  jobId: string;
  status: JobStatus;
  result?: { masteredAudioDataUri: string };
  error?: string;
}

export default function DashboardPage() {
  const [track, setTrack] = useState<File | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMastering, setIsMastering] = useState(false);
  const [masteredTrackUrl, setMasteredTrackUrl] = useState<string | null>(null);
  const [referenceTrackUrl, setReferenceTrackUrl] = useState<string | null>(null);
  const [masteringJobId, setMasteringJobId] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Create a ref for the upload form
  const uploadFormRef = useRef<HTMLFormElement>(null);


  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const checkJobStatus = async () => {
      if (!masteringJobId || !isMastering) return;

      try {
        const response = await fetch(`/api/master?jobId=${masteringJobId}`);
        const data: Job = await response.json();

        if (data.status === 'completed') {
          setMasteredTrackUrl(data.result!.masteredAudioDataUri);
          toast({ title: "Успіх!", description: "Трек успішно оброблено." });
          setIsMastering(false);
          setMasteringJobId(null);
        } else if (data.status === 'failed') {
          throw new Error(data.error || "Невідома помилка під час обробки.");
        }
        // If 'processing', do nothing and wait for the next poll
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Не вдалося перевірити статус завдання.";
        console.error("Mastering poll error:", error);
        toast({ title: "Помилка мастерингу", description: errorMessage, variant: "destructive" });
        setIsMastering(false);
        setMasteringJobId(null);
      }
    };

    if (isMastering && masteringJobId) {
      intervalId = setInterval(checkJobStatus, 3000); // Poll every 3 seconds
    }

    return () => clearInterval(intervalId);
  }, [isMastering, masteringJobId, toast]);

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
    setMasteringJobId(null);

    const formData = new FormData();
    formData.append('track', file);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let errorText = `Server error: ${response.statusText}`;
        const responseText = await response.text();
        try {
            const errorData = JSON.parse(responseText);
            errorText = errorData.error || JSON.stringify(errorData);
        } catch (e) {
            errorText = responseText;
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
      // Reset state if analysis fails
      setTrack(null);
      setTrackUrl(null);
    } finally {
      setIsLoading(false);
      // Reset the form to allow re-uploading the same file
      if(uploadFormRef.current) {
        uploadFormRef.current.reset();
      }
    }
  };

  const handleMastering = async (preset: MasterTrackWithPresetsInput['preset']) => {
    if (!track) {
        toast({ title: "Помилка", description: "Спочатку завантажте аудіофайл.", variant: "destructive" });
        return;
    }
    setIsMastering(true);
    setMasteredTrackUrl(null);
    setMasteringJobId(null);
    toast({ title: "Початок мастерингу...", description: `Трек відправлено на обробку з пресетом ${preset}.` });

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
            const responseText = await response.text();
            try {
                const errorData = JSON.parse(responseText);
                errorText = errorData.error || JSON.stringify(errorData);
            } catch (e) {
                errorText = responseText;
            }
            throw new Error(errorText);
        }

        const { jobId } = await response.json();
        setMasteringJobId(jobId);

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Не вдалося запустити завдання на мастеринг.";
        console.error("Mastering start error:", error);
        toast({ title: "Помилка запуску", description: errorMessage, variant: "destructive" });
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
