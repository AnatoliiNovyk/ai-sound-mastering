'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud } from 'lucide-react';

interface UploadCardProps {
  onUpload: (file: File) => void;
}

export function UploadCard({ onUpload }: UploadCardProps) {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onUpload(event.target.files[0]);
    }
  };

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="flex flex-col items-center justify-center space-y-4 rounded-lg border-2 border-dashed border-muted p-12 text-center">
          <UploadCloud className="h-12 w-12 text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">Drag & drop your audio file here</h3>
            <p className="text-sm text-muted-foreground">Supports WAV, MP3, FLAC, AAC</p>
          </div>
          <div className="flex items-center space-x-2">
            <hr className="w-20" />
            <span className="text-xs text-muted-foreground">OR</span>
            <hr className="w-20" />
          </div>
          <Button asChild variant="outline">
            <label htmlFor="file-upload" className="cursor-pointer">
              Browse Files
              <input id="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="audio/*" />
            </label>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
