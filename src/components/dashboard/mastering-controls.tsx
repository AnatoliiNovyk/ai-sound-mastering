
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { masteringPresets, streamingPlatforms } from '@/lib/data';
import React, { useState, useRef } from 'react';
import { Loader2, Zap, Upload } from 'lucide-react';
import type { MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';
import { useToast } from '@/hooks/use-toast';

interface MasteringControlsProps {
    isMastering: boolean;
    onMasterTrack: (preset: MasterTrackWithPresetsInput['preset']) => void;
    onReferenceUpload: (file: File) => void;
}

export function MasteringControls({ isMastering, onMasterTrack, onReferenceUpload }: MasteringControlsProps) {
  const [preset, setPreset] = useState<MasterTrackWithPresetsInput['preset'] | undefined>();
  const [intensity, setIntensity] = useState([50]);
  const [lufs, setLufs] = useState([-14]);
  const [limiter, setLimiter] = useState([75]);
  const { toast } = useToast();
  const referenceInputRef = useRef<HTMLInputElement>(null);

  const handleMasterClick = () => {
    if (!preset) {
        toast({
            title: "Помилка",
            description: "Будь ласка, виберіть пресет для мастерингу.",
            variant: "destructive"
        });
        return;
    }
    onMasterTrack(preset);
  }

  const handleReferenceFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onReferenceUpload(event.target.files[0]);
    }
    // Reset file input
    event.target.value = '';
  };

  return (
    <Card className="sticky top-24">
      <CardHeader>
        <CardTitle>Панель керування</CardTitle>
        <CardDescription>Налаштуйте параметри для ідеального звучання.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="preset">Пресет мастерингу</Label>
          <Select onValueChange={(value) => setPreset(value as MasterTrackWithPresetsInput['preset'])}>
            <SelectTrigger id="preset">
              <SelectValue placeholder="Виберіть пресет..." />
            </SelectTrigger>
            <SelectContent>
              {masteringPresets.map((p) => (
                <SelectItem key={p.id} value={p.name as any}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="intensity">Інтенсивність</Label>
          <Slider
            id="intensity"
            min={0}
            max={100}
            step={1}
            value={intensity}
            onValueChange={setIntensity}
          />
           <div className="flex justify-between text-xs text-muted-foreground">
            <span>Легка</span>
            <span>Збалансована</span>
            <span>Агресивна</span>
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <Label htmlFor="platform">Оптимізація для платформ</Label>
          <Select onValueChange={(val) => setLufs([streamingPlatforms.find(p => p.id === val)?.lufs ?? -14])}>
            <SelectTrigger id="platform">
              <SelectValue placeholder="Виберіть платформу..." />
            </SelectTrigger>
            <SelectContent>
              {streamingPlatforms.map((platform) => (
                <SelectItem key={platform.id} value={platform.id}>
                  {platform.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Accordion type="single" collapsible>
          <AccordionItem value="item-1">
            <AccordionTrigger className="text-sm">Розширені налаштування</AccordionTrigger>
            <AccordionContent className="space-y-6 pt-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="lufs">Цільова гучність (LUFS)</Label>
                  <span className="text-sm text-muted-foreground">{lufs[0]} LUFS</span>
                </div>
                <Slider
                  id="lufs"
                  min={-24}
                  max={-6}
                  step={0.5}
                  value={lufs}
                  onValueChange={setLufs}
                />
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                  <Label htmlFor="limiter">Сила лімітера</Label>
                  <span className="text-sm text-muted-foreground">{limiter[0]}%</span>
                </div>
                <Slider
                  id="limiter"
                  min={0}
                  max={100}
                  step={1}
                  value={limiter}
                  onValueChange={setLimiter}
                />
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <Separator />

        <div className="space-y-2">
          <Label>A/B Тестування</Label>
          <input 
            type="file" 
            ref={referenceInputRef} 
            className="hidden"
            onChange={handleReferenceFileChange}
            accept="audio/*"
          />
          <Button 
            variant="outline" 
            className="w-full" 
            onClick={() => referenceInputRef.current?.click()}
          >
            <Upload className="mr-2 h-4 w-4" />
            Завантажити референс
          </Button>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" size="lg" onClick={handleMasterClick} disabled={isMastering}>
          {isMastering ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Zap className="mr-2 h-4 w-4" />
          )}
          {isMastering ? 'Обробка...' : 'Мастеринг'}
        </Button>
      </CardFooter>
    </Card>
  );
}
