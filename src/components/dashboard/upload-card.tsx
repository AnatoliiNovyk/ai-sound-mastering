'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud } from 'lucide-react';
import React, { useRef } from 'react';

interface UploadCardProps {
  onUpload: (file: File) => void;
  isLoading?: boolean;
}

export function UploadCard({ onUpload, isLoading }: UploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onUpload(event.target.files[0]);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.files && event.dataTransfer.files[0]) {
      if (fileInputRef.current) {
        fileInputRef.current.files = event.dataTransfer.files;
      }
      onUpload(event.dataTransfer.files[0]);
    }
  };
  
  const handleButtonClick = () => {
    if (fileInputRef.current) {
        fileInputRef.current.click();
    }
  }

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div 
          className="flex flex-col items-center justify-center space-y-4 rounded-lg border-2 border-dashed border-muted p-12 text-center"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <UploadCloud className="h-12 w-12 text-muted-foreground" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">Перетягніть аудіофайл сюди</h3>
            <p className="text-sm text-muted-foreground">Підтримуються WAV, MP3, FLAC, AAC</p>
          </div>
          <div className="flex items-center space-x-2">
            <hr className="w-20" />
            <span className="text-xs text-muted-foreground">АБО</span>
            <hr className="w-20" />
          </div>
          <Button type="button" variant="outline" onClick={handleButtonClick}>
              Вибрати файл
          </Button>
          <input 
            id="file-upload" 
            type="file" 
            ref={fileInputRef}
            className="sr-only" 
            onChange={handleFileChange} 
            accept="audio/*" 
            disabled={isLoading} 
          />
        </div>
      </CardContent>
    </Card>
  );
}
