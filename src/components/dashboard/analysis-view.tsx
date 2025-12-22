import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Waveform } from '@/components/dashboard/waveform';

function AnalysisStat({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="flex flex-col items-center justify-center p-4 bg-muted rounded-lg text-center">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-2xl font-bold text-primary">
        {value}
        {unit && <span className="text-lg ml-1">{unit}</span>}
      </span>
    </div>
  );
}

export function AnalysisView() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Track Analysis</CardTitle>
        <CardDescription>AI-powered insights into your audio.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Waveform />
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-semibold">Stargazer's Ascent</h3>
            <p className="text-sm text-muted-foreground">by Orion Nebula</p>
          </div>
          <Badge variant="secondary">Electronic</Badge>
        </div>
        <Separator />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <AnalysisStat label="Loudness" value="-12.5" unit="LUFS" />
          <AnalysisStat label="Dynamic Range" value="8.2" unit="DR" />
          <AnalysisStat label="Peak" value="-1.1" unit="dB" />
          <AnalysisStat label="Stereo Width" value="92" unit="%" />
        </div>
      </CardContent>
    </Card>
  );
}
