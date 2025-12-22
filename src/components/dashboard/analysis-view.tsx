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
import { Skeleton } from '@/components/ui/skeleton';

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

export type AnalysisResult = {
  trackName: string;
  artistName: string;
  genre: string;
  stats: {
    lufs: number;
    dynamicRange: number;
    peak: number;
    stereoWidth: number;
  }
}

interface AnalysisViewProps {
  isLoading: boolean;
  result: AnalysisResult | null;
}

export function AnalysisView({ isLoading, result }: AnalysisViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Аналіз треку</CardTitle>
        <CardDescription>Аналітика вашого аудіо на основі AI.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Waveform />
        {isLoading ? (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Separator />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          </div>
        ) : result ? (
          <>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold">{result.trackName}</h3>
                <p className="text-sm text-muted-foreground">by {result.artistName}</p>
              </div>
              <Badge variant="secondary">{result.genre}</Badge>
            </div>
            <Separator />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <AnalysisStat label="Гучність" value={result.stats.lufs} unit="LUFS" />
              <AnalysisStat label="Динамічний діапазон" value={result.stats.dynamicRange} unit="DR" />
              <AnalysisStat label="Пікове значення" value={result.stats.peak} unit="dB" />
              <AnalysisStat label="Стерео ширина" value={result.stats.stereoWidth} unit="%" />
            </div>
          </>
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            <p>Результати аналізу з'являться тут.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
