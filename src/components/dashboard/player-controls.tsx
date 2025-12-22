
"use client";

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface PlayerControlsProps {
  trackName: string;
  originalUrl: string | null;
  masteredUrl: string | null;
}

export function PlayerControls({ trackName, originalUrl, masteredUrl }: PlayerControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState([0]);
  const [useMastered, setUseMastered] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  
  const currentUrl = (useMastered && masteredUrl) ? masteredUrl : originalUrl;

  useEffect(() => {
    // When the component mounts, or when the urls change, set the initial source
    if (audioRef.current && currentUrl) {
        if(audioRef.current.src !== currentUrl) {
            audioRef.current.src = currentUrl;
            // When src changes, we might want to start from the beginning
            audioRef.current.currentTime = 0;
            setProgress([0]);
            if (isPlaying) {
                audioRef.current.play().catch(e => console.error("Playback error on URL change:", e));
            }
        }
    }
    
    // When masteredUrl becomes available, switch to it
    if(masteredUrl && !useMastered) {
        setUseMastered(true);
    }

  }, [useMastered, originalUrl, masteredUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const setAudioData = () => {
        setDuration(audio.duration);
        setCurrentTime(audio.currentTime);
    }

    const setAudioTime = () => {
        const newProgress = (audio.currentTime / audio.duration) * 100;
        setProgress([newProgress]);
        setCurrentTime(audio.currentTime);
    }

    audio.addEventListener('loadeddata', setAudioData);
    audio.addEventListener('timeupdate', setAudioTime);
    audio.addEventListener('ended', () => setIsPlaying(false));


    return () => {
      audio.removeEventListener('loadeddata', setAudioData);
      audio.removeEventListener('timeupdate', setAudioTime);
      audio.removeEventListener('ended', () => setIsPlaying(false));
    }
  }, []);

  const togglePlay = () => {
    if (!audioRef.current || !currentUrl) return;

    if (audioRef.current.src !== currentUrl) {
        audioRef.current.src = currentUrl;
    }

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => console.error("Playback error:", e));
    }
    setIsPlaying(!isPlaying);
  };


  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
        audioRef.current.currentTime = (value[0] / 100) * duration;
        setProgress(value);
    }
  }

  const formatTime = (time: number) => {
    if (isNaN(time) || time === Infinity) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  return (
    <Card>
      <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={togglePlay} disabled={!originalUrl}>
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
          <div>
            <p className="font-semibold truncate max-w-48" title={trackName}>{trackName}</p>
            <p className="text-sm text-muted-foreground">Зараз грає</p>
          </div>
        </div>

        <div className="w-full sm:w-1/2 flex items-center gap-4">
          <span className="text-xs text-muted-foreground">{formatTime(currentTime)}</span>
          <Slider value={progress} onValueChange={handleSeek} disabled={!originalUrl} />
          <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
        </div>

        <div className="flex items-center gap-3">
          <Label htmlFor="ab-switch" className="text-sm text-muted-foreground">Оригінал</Label>
          <Switch 
            id="ab-switch" 
            checked={useMastered}
            onCheckedChange={setUseMastered}
            disabled={!masteredUrl}
          />
          <Label htmlFor="ab-switch" className={cn("text-sm font-medium", masteredUrl ? "text-primary" : "text-muted-foreground")}>Мастер</Label>
        </div>
      </CardContent>
      <audio 
        ref={audioRef}
        onLoadedData={() => setProgress([0])}
      />
    </Card>
  );
}
