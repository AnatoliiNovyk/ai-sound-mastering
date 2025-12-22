
"use client";

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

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

  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.src = (useMastered && masteredUrl) ? masteredUrl : originalUrl || '';
        if (isPlaying) {
            audioRef.current.play().catch(e => console.error("Playback error:", e));
        }
    }
  }, [useMastered, originalUrl, masteredUrl]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Playback error:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
        const newProgress = (audioRef.current.currentTime / audioRef.current.duration) * 100;
        setProgress([newProgress]);
    }
  }

  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
        audioRef.current.currentTime = (value[0] / 100) * audioRef.current.duration;
        setProgress(value);
    }
  }

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  return (
    <Card>
      <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={togglePlay}>
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
          <div>
            <p className="font-semibold truncate max-w-48" title={trackName}>{trackName}</p>
            <p className="text-sm text-muted-foreground">Зараз грає</p>
          </div>
        </div>

        <div className="w-full sm:w-1/2 flex items-center gap-4">
          <span className="text-xs text-muted-foreground">{formatTime(audioRef.current?.currentTime ?? 0)}</span>
          <Slider value={progress} onValueChange={handleSeek} />
          <span className="text-xs text-muted-foreground">{formatTime(audioRef.current?.duration ?? 0)}</span>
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
        onTimeUpdate={handleTimeUpdate}
        onLoadedData={() => setProgress([0])}
        onEnded={() => setIsPlaying(false)}
      />
    </Card>
  );
}
