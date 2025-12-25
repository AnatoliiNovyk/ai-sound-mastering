"use client";

import { useEffect, useState, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { getProject, addTrackToProject } from '@/lib/db';
import type { Project, Track } from '@/lib/types';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription 
} from "@/components/ui/dialog";
import { 
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Loader2, Music, Upload, AlertTriangle, Play, Pause, Wand2 } from "lucide-react";
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";
import { v4 as uuidv4 } from 'uuid';
import { PlayerControls } from '@/components/dashboard/player-controls';

const PRESETS = ['EDM', 'Hip-Hop', 'Pop', 'Rock', 'Classical', 'Jazz', 'Drum & Bass', 'Neurofunk'];

export default function ProjectDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Player State
  const [activeTrack, setActiveTrack] = useState<Track | null>(null);
  const [activeOriginalUrl, setActiveOriginalUrl] = useState<string | null>(null);
  const [activeMasteredUrl, setActiveMasteredUrl] = useState<string | null>(null);
  const [initialPlayerSource, setInitialPlayerSource] = useState<'original' | 'master'>('original');
  const [isPlayerPlaying, setIsPlayerPlaying] = useState(false);

  // Mastering State
  const [isMasteringOpen, setIsMasteringOpen] = useState(false);
  const [selectedTrackForMastering, setSelectedTrackForMastering] = useState<Track | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [isMasteringProcessing, setIsMasteringProcessing] = useState(false);

  const refreshProject = async () => {
    try {
      const data = await getProject(id);
      if (data) setProject(data);
    } catch (e) {
      console.error("Error refreshing project", e);
    }
  };

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        const data = await getProject(id);
        if (!data) {
          setError("Проект не знайдено або у вас немає прав доступу.");
          return;
        }
        setProject(data);
      } catch (err: any) {
        console.error("Error loading project:", err);
        setError(err.message || "Сталася помилка при завантаженні проекту.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user, id]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !project) return;

    if (!file.type.startsWith('audio/')) {
        toast({ title: "Помилка", description: "Будь ласка, завантажте аудіофайл.", variant: "destructive" });
        return;
    }

    setUploading(true);
    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('projectId', project.id);

        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) throw new Error('Upload failed');
        const data = await response.json();
        
        const newTrack: Track = {
            id: uuidv4(),
            title: file.name.replace(/\.[^/.]+$/, ""),
            artist: "Unknown Artist",
            duration: 0,
            coverArt: "/placeholder.svg",
            url: data.url
        };

        await addTrackToProject(project.id, newTrack);
        toast({ title: "Успіх", description: "Трек завантажено." });
        await refreshProject();

    } catch (error) {
        console.error("Upload error:", error);
        toast({ title: "Помилка", description: "Не вдалося завантажити трек.", variant: "destructive" });
    } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openMasteringDialog = (track: Track) => {
      setSelectedTrackForMastering(track);
      setSelectedPreset('');
      setIsMasteringOpen(true);
  };

  const saveMasteredFile = async (dataUri: string, originalTitle: string, preset: string): Promise<string> => {
      const res = await fetch(dataUri);
      const blob = await res.blob();
      const file = new File([blob], `${originalTitle} (Mastered ${preset}).mp3`, { type: 'audio/mpeg' });
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', project!.id);

      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!uploadRes.ok) throw new Error('Failed to save mastered file');
      const data = await uploadRes.json();
      return data.url;
  };

  const startMastering = async () => {
      if (!selectedTrackForMastering || !selectedPreset || !project) return;

      setIsMasteringProcessing(true);
      toast({ title: "Мастеринг розпочато", description: "Це може зайняти хвилину..." });

      try {
          const formData = new FormData();
          formData.append('fileUrl', selectedTrackForMastering.url!); 
          formData.append('preset', selectedPreset);

          const res = await fetch('/api/master', { method: 'POST', body: formData });
          const data = await res.json();

          if (!res.ok) throw new Error(data.error || 'Mastering start failed');

          const checkStatus = async () => {
              const statusRes = await fetch(`/api/master?jobId=${data.jobId}`);
              const statusData = await statusRes.json();

              if (statusData.status === 'completed') {
                  const permanentUrl = await saveMasteredFile(statusData.url, selectedTrackForMastering.title, selectedPreset);

                  const newTrack: Track = {
                      id: uuidv4(),
                      title: `${selectedTrackForMastering.title} (Mastered ${selectedPreset})`,
                      artist: selectedTrackForMastering.artist,
                      duration: 0,
                      coverArt: "/placeholder.svg",
                      url: permanentUrl,
                      lufs: -14 
                  };

                  await addTrackToProject(project.id, newTrack);
                  setIsMasteringProcessing(false);
                  setIsMasteringOpen(false);
                  toast({ title: "Готово!", description: "Мастер-трек додано." });
                  await refreshProject();
              } else if (statusData.status === 'failed') {
                  throw new Error(statusData.error);
              } else {
                  setTimeout(checkStatus, 2000); 
              }
          };
          checkStatus();

      } catch (error: any) {
          console.error("Mastering error:", error);
          toast({ title: "Помилка мастерингу", description: error.message, variant: "destructive" });
          setIsMasteringProcessing(false);
      }
  };

  const findPairTrack = (track: Track): { original: string | null, master: string | null } => {
      if (!project?.tracks) return { original: track.url!, master: null };

      const isMaster = track.title.includes("(Mastered");
      
      if (isMaster) {
          const originalTitle = track.title.split(" (Mastered")[0];
          const originalTrack = project.tracks.find(t => t.title === originalTitle);
          return { original: originalTrack?.url || null, master: track.url || null };
      } else {
          const masterTrack = project.tracks.find(t => t.title.startsWith(track.title + " (Mastered"));
          return { original: track.url || null, master: masterTrack?.url || null };
      }
  };

  const handleTrackPlay = (track: Track) => {
    if (activeTrack?.id === track.id) {
        setIsPlayerPlaying(!isPlayerPlaying);
    } else {
        const { original, master } = findPairTrack(track);
        const isMasterTitle = track.title.includes("(Mastered");
        
        setInitialPlayerSource(isMasterTitle ? 'master' : 'original');
        setActiveTrack(track);
        setActiveOriginalUrl(original);
        setActiveMasteredUrl(master);
        setIsPlayerPlaying(true);
    }
  };

  const handlePlayerSourceChange = (source: 'original' | 'master' | 'reference') => {
      if (!activeTrack || !project?.tracks) return;

      const { original, master } = findPairTrack(activeTrack);
      let targetUrl = source === 'original' ? original : master;
      
      if (targetUrl) {
          const targetTrack = project.tracks.find(t => t.url === targetUrl);
          if (targetTrack && targetTrack.id !== activeTrack.id) {
              setActiveTrack(targetTrack);
              setInitialPlayerSource(source === 'master' ? 'master' : 'original');
          }
      }
  };

  if (loading) return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (error) return <div className="text-center mt-20">{error}</div>; 
  if (!project) return null;

  return (
    <div className="space-y-6 pb-24"> 
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="audio/*" className="hidden" />

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild><Link href="/dashboard/projects"><ArrowLeft className="h-5 w-5" /></Link></Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>Створено: {project.createdAt}</span>
            <Badge variant="secondary">{project.status}</Badge>
          </div>
        </div>
        <div className="ml-auto">
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="bg-[#673AB7] hover:bg-[#5E35B1]">
                {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Додати трек
            </Button>
        </div>
      </div>

      {/* Tracks List */}
      <Card>
        <CardHeader>
          <CardTitle>Треки</CardTitle>
          <CardDescription>Список треків у цьому проекті.</CardDescription>
        </CardHeader>
        <CardContent>
          {project.tracks.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>У цьому проекті поки немає треків.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {project.tracks.map((track) => {
                  const isActive = activeTrack?.id === track.id;
                  const showPause = isActive && isPlayerPlaying;
                  const isMaster = track.title.includes("(Mastered");

                  return (
                    <div key={track.id} className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${isActive ? 'bg-accent/50 border-primary/50' : 'bg-card hover:bg-accent/50'}`}>
                        <div className="flex items-center gap-4">
                            <div className={`h-10 w-10 rounded flex items-center justify-center ${isMaster ? 'bg-[#673AB7]/10' : 'bg-primary/10'}`}>
                                <Music className={`h-5 w-5 ${isMaster ? 'text-[#673AB7]' : 'text-primary'}`} />
                            </div>
                            <div>
                                <p className="font-medium">{track.title}</p>
                                <p className="text-sm text-muted-foreground">{track.artist}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant={isMaster ? "default" : "outline"} className={isMaster ? "bg-[#673AB7]" : ""}>
                                {isMaster ? "Master" : "Original"}
                            </Badge>
                            
                            {!isMaster && (
                                <Button size="sm" variant="ghost" onClick={() => openMasteringDialog(track)} title="Master this track">
                                    <Wand2 className="h-4 w-4 text-[#673AB7]" />
                                </Button>
                            )}

                            <Button 
                                variant={isActive ? "default" : "ghost"}
                                size="icon"
                                onClick={() => handleTrackPlay(track)}
                                disabled={!track.url}
                            >
                                {showPause ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                            </Button>
                        </div>
                    </div>
                  );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mastering Dialog */}
      <Dialog open={isMasteringOpen} onOpenChange={setIsMasteringOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Мастеринг треку</DialogTitle>
                <DialogDescription>
                    Оберіть жанр для треку "{selectedTrackForMastering?.title}".
                </DialogDescription>
            </DialogHeader>
            <div className="py-4">
                <Label>Пресет / Жанр</Label>
                <Select value={selectedPreset} onValueChange={setSelectedPreset}>
                    <SelectTrigger className="w-full mt-2">
                        <SelectValue placeholder="Оберіть жанр" />
                    </SelectTrigger>
                    <SelectContent>
                        {PRESETS.map(preset => (
                            <SelectItem key={preset} value={preset}>{preset}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setIsMasteringOpen(false)} disabled={isMasteringProcessing}>Скасувати</Button>
                <Button onClick={startMastering} disabled={!selectedPreset || isMasteringProcessing} className="bg-[#673AB7] hover:bg-[#5E35B1]">
                    {isMasteringProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Почати мастеринг
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Fixed Player */}
      {activeTrack && (
        <div className="fixed bottom-0 left-0 right-0 md:left-64 z-50 p-4 bg-background border-t">
            <PlayerControls 
                trackName={activeTrack.title}
                originalUrl={activeOriginalUrl}
                masteredUrl={activeMasteredUrl}
                referenceUrl={null}
                isPlaying={isPlayerPlaying}
                onPlayPause={() => setIsPlayerPlaying(!isPlayerPlaying)}
                onStateChange={setIsPlayerPlaying}
                initialSource={initialPlayerSource}
                onSourceChange={handlePlayerSourceChange} // Pass the handler
            />
        </div>
      )}
    </div>
  );
}
