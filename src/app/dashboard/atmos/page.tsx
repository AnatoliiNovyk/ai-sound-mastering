"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UploadCloud, Layers, Loader2, FileMusic, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';


export default function AtmosPage() {
    const [stems, setStems] = useState<File[]>([]);
    const [layout, setLayout] = useState('7.1.4');
    const [isGenerating, setIsGenerating] = useState(false);
    const { toast } = useToast();

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            setStems(prev => [...prev, ...Array.from(event.target.files!)]);
        }
    };

    const removeFile = (fileName: string) => {
        setStems(prev => prev.filter(file => file.name !== fileName));
    };

    const handleGenerate = async () => {
        if (stems.length < 2) {
            toast({
                title: "Помилка",
                description: "Будь ласка, завантажте принаймні два стеми.",
                variant: "destructive"
            });
            return;
        }

        setIsGenerating(true);
        toast({ title: "Починаємо генерацію...", description: "Процес може зайняти кілька хвилин." });

        // Placeholder for AI flow call
        await new Promise(resolve => setTimeout(resolve, 5000));

        setIsGenerating(false);
        toast({ title: "Успіх!", description: "Dolby Atmos майстер успішно згенеровано." });
    };

    return (
        <div className="grid gap-8">
            <Card>
                <CardHeader>
                    <CardTitle>Мастеринг в Dolby Atmos</CardTitle>
                    <CardDescription>
                        Завантажте ваші мультитреки (стеми), щоб створити мастер у форматі Dolby Atmos.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label>Завантаження стемів</Label>
                        <div className="flex flex-col items-center justify-center space-y-4 rounded-lg border-2 border-dashed border-muted p-12 text-center">
                            <UploadCloud className="h-12 w-12 text-muted-foreground" />
                            <div className="space-y-1">
                                <h3 className="text-lg font-semibold">Перетягніть файли сюди</h3>
                                <p className="text-sm text-muted-foreground">Підтримуються WAV, AIFF, FLAC 48 кГц / 24-біт</p>
                            </div>
                            <Button asChild variant="outline">
                                <label htmlFor="stems-upload" className="cursor-pointer">
                                    Вибрати файли
                                    <input id="stems-upload" type="file" className="sr-only" onChange={handleFileChange} multiple accept="audio/wav,audio/aiff,audio/flac" />
                                </label>
                            </Button>
                        </div>
                    </div>
                    {stems.length > 0 && (
                        <div className="space-y-3">
                            <Label>Завантажені стеми ({stems.length})</Label>
                            <div className="space-y-2 rounded-md border p-3">
                                {stems.map((file, index) => (
                                    <div key={index} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                                        <div className="flex items-center gap-3">
                                            <FileMusic className="h-5 w-5 text-primary" />
                                            <span className="text-sm font-medium">{file.name}</span>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFile(file.name)}>
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="layout">Конфігурація об'єктів</Label>
                        <Select onValueChange={setLayout} defaultValue={layout}>
                            <SelectTrigger id="layout">
                                <SelectValue placeholder="Виберіть конфігурацію..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="7.1.4">7.1.4 Bed</SelectItem>
                                <SelectItem value="5.1.2" disabled>5.1.2 Bed (незабаром)</SelectItem>
                                <SelectItem value="custom" disabled>Власна (незабаром)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button className="w-full sm:w-auto" size="lg" onClick={handleGenerate} disabled={isGenerating || stems.length < 2}>
                        {isGenerating ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <Layers className="mr-2 h-4 w-4" />
                        )}
                        {isGenerating ? 'Генерація...' : 'Створити Atmos Master'}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
