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
import { useState } from 'react';
import { Zap } from 'lucide-react';

export function MasteringControls() {
  const [intensity, setIntensity] = useState([50]);
  const [lufs, setLufs] = useState([-14]);
  const [limiter, setLimiter] = useState([75]);

  return (
    <Card className="sticky top-24">
      <CardHeader>
        <CardTitle>Mastering Controls</CardTitle>
        <CardDescription>Fine-tune your track to perfection.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="preset">Mastering Preset</Label>
          <Select>
            <SelectTrigger id="preset">
              <SelectValue placeholder="Select a preset..." />
            </SelectTrigger>
            <SelectContent>
              {masteringPresets.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>
                  {preset.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="intensity">Intensity</Label>
          <Slider
            id="intensity"
            min={0}
            max={100}
            step={1}
            value={intensity}
            onValueChange={setIntensity}
          />
           <div className="flex justify-between text-xs text-muted-foreground">
            <span>Subtle</span>
            <span>Balanced</span>
            <span>Aggressive</span>
          </div>
        </div>

        <Separator />

        <div className="space-y-2">
          <Label htmlFor="platform">Streaming Platform Optimization</Label>
          <Select onValueChange={(val) => setLufs([streamingPlatforms.find(p => p.id === val)?.lufs ?? -14])}>
            <SelectTrigger id="platform">
              <SelectValue placeholder="Select a platform..." />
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
            <AccordionTrigger className="text-sm">Advanced Controls</AccordionTrigger>
            <AccordionContent className="space-y-6 pt-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="lufs">Target LUFS</Label>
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
                  <Label htmlFor="limiter">Limiting Strength</Label>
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
      </CardContent>
      <CardFooter>
        <Button className="w-full" size="lg">
          <Zap className="mr-2 h-4 w-4" />
          Master Track
        </Button>
      </CardFooter>
    </Card>
  );
}
