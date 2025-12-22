"use client";

import { useState } from 'react';
import { AnalysisView } from '@/components/dashboard/analysis-view';
import { MasteringControls } from '@/components/dashboard/mastering-controls';
import { PlayerControls } from '@/components/dashboard/player-controls';
import { UploadCard } from '@/components/dashboard/upload-card';

export default function DashboardPage() {
  const [track, setTrack] = useState<File | null>(null);

  const handleUpload = (file: File) => {
    // In a real app, you would process the file here
    setTrack(file);
  };

  if (!track) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold">Welcome to AuraMaster</h1>
            <p className="text-muted-foreground">Start by uploading your track to begin the mastering process.</p>
          </div>
          <UploadCard onUpload={handleUpload} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      <div className="xl:col-span-4">
        <MasteringControls />
      </div>
      <div className="xl:col-span-8 space-y-8">
        <AnalysisView />
        <PlayerControls />
      </div>
    </div>
  );
}
