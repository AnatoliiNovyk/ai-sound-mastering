"use client";

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

type AudioSource = 'original' | 'master' | 'reference';

interface PlayerControlsProps {
  trackName: string;
  originalUrl: string | null;
  masteredUrl: string | null;
  referenceUrl: string | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onStateChange?: (playing: boolean) => void;
  initialSource?: AudioSource;
  onSourceChange?: (source: AudioSource) => void; // New prop
}

export function PlayerControls({ 
  trackName, 
  originalUrl, 
  masteredUrl, 
  referenceUrl,
  isPlaying,
  onPlayPause,
  onStateChange,
  initialSource = 'original',
  onSourceChange
}: PlayerControlsProps) {
  const [progress, setProgress] = useState([0]);
  const [activeSource, setActiveSource] = useState<AudioSource>(initialSource);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const { toast } = useToast();
  
  const sources: Record<AudioSource, string | null> = {
    original: originalUrl,
    master: masteredUrl,
    reference: referenceUrl
  };

  const currentUrl = sources[activeSource];

  // Sync Audio Element with Prop
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying && audio.paused) {
      audio.play().catch(e => {
        console.error("Playback error:", e);
        onStateChange?.(false);
        toast({
            title: 'Помилка відтворення',
            description: 'Не вдалося відтворити файл.',
            variant: 'destructive',
        });
      });
    } else if (!isPlaying && !audio.paused) {
      audio.pause();
    }
  }, [isPlaying, currentUrl]);

  // Handle Audio Events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
        if (!isNaN(audio.duration) && isFinite(audio.duration)) {
            const newProgress = (audio.currentTime / audio.duration) * 100;
            setProgress([newProgress]);
            setCurrentTime(audio.currentTime);
        }
    };
    
    const handleLoadedMetadata = () => {
        if (!isNaN(audio.duration) && isFinite(audio.duration)) {
            setDuration(audio.duration);
        }
    };

    const handleEnded = () => {
        onStateChange?.(false);
        setProgress([0]);
        setCurrentTime(0);
        audio.currentTime = 0;
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [onStateChange]);

  // Handle Source Change (Load & Seek logic)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    if (currentUrl && audio.src !== currentUrl) {
      const wasPlaying = isPlaying; 
      const storedTime = audio.currentTime;

      audio.src = currentUrl;
      audio.load();

      const canPlayHandler = () => {
         if (isFinite(storedTime) && storedTime > 0) {
             if (activeSource !== 'original') audio.currentTime = storedTime;
             if (activeSource === 'original' && masteredUrl) audio.currentTime = storedTime; 
         }
         
         if (wasPlaying) {
             audio.play().catch(() => onStateChange?.(false));
         }
         audio.removeEventListener('canplay', canPlayHandler);
      };
      audio.addEventListener('canplay', canPlayHandler);

    } else if (!currentUrl) {
      audio.pause();
      audio.src = '';
    }
  }, [currentUrl]); 

  // Reset/Set active source when props change (new track or explicit switch)
  useEffect(() => {
      if (initialSource) {
          setActiveSource(initialSource);
      }
  }, [originalUrl, masteredUrl, initialSource]);

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (audio && isFinite(duration)) {
        const newTime = (value[0] / 100) * duration;
        audio.currentTime = newTime;
        setCurrentTime(newTime);
        setProgress(value);
    }
  }

  const formatTime = (time: number) => {
    if (isNaN(time) || !isFinite(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  return (
    <Card>
      <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onPlayPause} disabled={!currentUrl}>
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
          <div>
            <p className="font-semibold truncate max-w-48" title={trackName}>{trackName}</p>
            <p className="text-sm text-muted-foreground">Зараз грає</p>
          </div>
        </div>

        <div className="w-full sm:w-1/2 flex items-center gap-4">
          <span className="text-xs text-muted-foreground">{formatTime(currentTime)}</span>
          <Slider value={progress} onValueChange={handleSeek} disabled={!currentUrl || !isFinite(duration)} />
          <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
        </div>

        <RadioGroup 
            value={activeSource} 
            onValueChange={(value) => {
                const newSource = value as AudioSource;
                setActiveSource(newSource);
                onSourceChange?.(newSource);
            }}
            className="flex items-center gap-4"
        >
            <div className="flex items-center space-x-2">
                <RadioGroupItem value="original" id="r-original" />
                <Label htmlFor="r-original" className="text-sm">Оригінал</Label>
            </div>
            <div className="flex items-center space-x-2">
                <RadioGroupItem value="master" id="r-master" disabled={!masteredUrl} />
                <Label htmlFor="r-master" className={cn("text-sm", !masteredUrl && "text-muted-foreground")}>Мастер</Label>
            </div>
            {referenceUrl && (
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="reference" id="r-reference" />
                    <Label htmlFor="r-reference" className="text-sm">Референс</Label>
                </div>
            )}
        </RadioGroup>

      </CardContent>
      <audio ref={audioRef} />
    </Card>
  );
}
