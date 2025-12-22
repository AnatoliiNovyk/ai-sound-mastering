"use client";

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

interface PlayerControlsProps {
  trackName: string;
}

export function PlayerControls({ trackName }: PlayerControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState([35]);

  return (
    <Card>
      <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
          <div>
            <p className="font-semibold truncate max-w-48" title={trackName}>{trackName}</p>
            <p className="text-sm text-muted-foreground">Зараз грає</p>
          </div>
        </div>

        <div className="w-full sm:w-1/2 flex items-center gap-4">
          <span className="text-xs text-muted-foreground">1:23</span>
          <Slider value={progress} onValueChange={setProgress} />
          <span className="text-xs text-muted-foreground">4:07</span>
        </div>

        <div className="flex items-center gap-3">
          <Label htmlFor="ab-switch" className="text-sm text-muted-foreground">Оригінал</Label>
          <Switch id="ab-switch" />
          <Label htmlFor="ab-switch" className="text-sm font-medium text-primary">Мастер</Label>
        </div>
      </CardContent>
    </Card>
  );
}
