
"use client";

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';

type AudioSource = 'original' | 'master' | 'reference';

interface PlayerControlsProps {
  trackName: string;
  originalUrl: string | null;
  masteredUrl: string | null;
  referenceUrl: string | null;
}

export function PlayerControls({ trackName, originalUrl, masteredUrl, referenceUrl }: PlayerControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState([0]);
  const [activeSource, setActiveSource] = useState<AudioSource>('original');
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  
  const sources: Record<AudioSource, string | null> = {
    original: originalUrl,
    master: masteredUrl,
    reference: referenceUrl
  };

  const currentUrl = sources[activeSource];

  useEffect(() => {
    // Automatically switch to master when it becomes available
    if(masteredUrl && activeSource === 'original') {
        setActiveSource('master');
    }
    // If the current source becomes unavailable (e.g., new track uploaded), switch back to original
    if (!currentUrl) {
      setActiveSource('original');
    }
  }, [masteredUrl, referenceUrl, currentUrl, activeSource]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let wasPlaying = isPlaying;

    if (currentUrl && audio.src !== currentUrl) {
        const storedTime = audio.currentTime;
        audio.src = currentUrl;
        audio.load();
        audio.currentTime = storedTime; // Try to keep the position
        if (wasPlaying) {
            audio.play().catch(e => console.error("Playback error on source change:", e));
        }
    }

    const setAudioData = () => {
        if (isFinite(audio.duration)) {
            setDuration(audio.duration);
        }
    }

    const setAudioTime = () => {
        if (isFinite(audio.duration)) {
            const newProgress = (audio.currentTime / audio.duration) * 100;
            setProgress([newProgress]);
            setCurrentTime(audio.currentTime);
        }
    }
    
    const handleEnded = () => {
        setIsPlaying(false);
        setProgress([0]);
        setCurrentTime(0);
    }
    
    audio.addEventListener('loadeddata', setAudioData);
    audio.addEventListener('timeupdate', setAudioTime);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadeddata', setAudioData);
      audio.removeEventListener('timeupdate', setAudioTime);
      audio.removeEventListener('ended', handleEnded);
    }
  }, [currentUrl]); // Rerun effect when a new source URL is determined

  const togglePlay = () => {
    if (!audioRef.current || !currentUrl) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => console.error("Playback error:", e));
    }
    setIsPlaying(!isPlaying);
  };


  const handleSeek = (value: number[]) => {
    if (audioRef.current && isFinite(duration)) {
        audioRef.current.currentTime = (value[0] / 100) * duration;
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
          <Slider value={progress} onValueChange={handleSeek} disabled={!originalUrl || !isFinite(duration)} />
          <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
        </div>

        <RadioGroup 
            value={activeSource} 
            onValueChange={(value) => setActiveSource(value as AudioSource)} 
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
      <audio 
        ref={audioRef}
        src={originalUrl ?? undefined}
        onLoadedData={() => {
            if(audioRef.current) {
                setDuration(audioRef.current.duration);
            }
        }}
      />
    </Card>
  );
}
