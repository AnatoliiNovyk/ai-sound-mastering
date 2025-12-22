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

  // Determine the current URL based on the active source
  const currentUrl = sources[activeSource];
  
  // Effect to handle source changes and audio element updates
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
  
    // Store playback state
    const wasPlaying = isPlaying;
    const storedTime = audio.currentTime;
  
    // Function to safely play audio
    const playAudio = () => {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(e => {
          console.error("Playback error:", e);
          setIsPlaying(false);
        });
      }
    };
  
    // If the active source URL is valid and different from the current src, update it
    if (currentUrl && audio.src !== currentUrl) {
      audio.src = currentUrl;
      audio.load();
      // Restore playback position and state after the new source is ready
      audio.onloadeddata = () => {
        if (isFinite(storedTime)) {
            audio.currentTime = storedTime;
        }
        if (wasPlaying) {
          playAudio();
        }
      };
    } else if (!currentUrl && audio.src) {
        // If current source is invalid (e.g. null), pause and reset
        audio.pause();
        audio.src = "";
        setIsPlaying(false);
    }
  
    const handleTimeUpdate = () => {
      if (audio.duration > 0 && isFinite(audio.duration)) {
        const newProgress = (audio.currentTime / audio.duration) * 100;
        setProgress([newProgress]);
        setCurrentTime(audio.currentTime);
      }
    };
  
    const handleLoadedData = () => {
      if (isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
  
    const handleEnded = () => {
      setIsPlaying(false);
      setProgress([0]);
      setCurrentTime(0);
      audio.currentTime = 0;
    };
  
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadeddata', handleLoadedData);
    audio.addEventListener('ended', handleEnded);
  
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadeddata', handleLoadedData);
      audio.removeEventListener('ended', handleEnded);
      audio.onloadeddata = null; // Clean up the specific handler
    };
  }, [currentUrl]); // Rerun only when the final URL changes


  // Effect to automatically switch to master when it becomes available
  useEffect(() => {
    if (masteredUrl) {
      setActiveSource('master');
    } else {
      // If master becomes null (e.g. new upload), switch back to original
      setActiveSource('original');
    }
  }, [masteredUrl]);

  const togglePlay = () => {
    if (!audioRef.current || !currentUrl) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => {
          console.error("Playback error on toggle:", e);
          setIsPlaying(false); // Ensure state is correct on error
      });
    }
    setIsPlaying(!isPlaying);
  };


  const handleSeek = (value: number[]) => {
    if (audioRef.current && isFinite(duration)) {
        const newTime = (value[0] / 100) * duration;
        audioRef.current.currentTime = newTime;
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
          <Button variant="ghost" size="icon" onClick={togglePlay} disabled={!currentUrl}>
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
      {/* The audio element is now simpler, all logic is in useEffect */}
      <audio ref={audioRef} />
    </Card>
  );
}
