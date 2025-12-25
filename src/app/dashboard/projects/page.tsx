"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { createProject, getUserProjects } from '@/lib/db';
import type { Project } from '@/lib/types';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { FolderPlus, ListFilter, Loader2, Plus } from "lucide-react";
import Link from 'next/link';
import { useToast } from "@/hooks/use-toast";

export default function ProjectsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create Project State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Load projects
  useEffect(() => {
    async function load() {
      if (user) {
        try {
          const data = await getUserProjects(user.uid);
          setProjects(data);
        } catch (error) {
          console.error("Error loading projects:", error);
          toast({
            title: "Помилка",
            description: "Не вдалося завантажити проекти.",
            variant: "destructive",
          });
        } finally {
          setLoading(false);
        }
      }
    }
    load();
  }, [user, toast]);

  // Handle Create
  const handleCreateProject = async () => {
    if (!newProjectName.trim() || !user) return;
    
    setIsCreating(true);
    try {
      await createProject(user.uid, newProjectName);
      
      // Reload list
      const data = await getUserProjects(user.uid);
      setProjects(data);
      
      toast({
        title: "Успіх",
        description: `Проект "${newProjectName}" створено.`,
      });
      
      setNewProjectName('');
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error creating project:", error);
      toast({
        title: "Помилка",
        description: "Не вдалося створити проект.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) {
     return (
        <div className="flex h-64 items-center justify-center">
             <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
     );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle>Проекти</CardTitle>
            <CardDescription>
              Керуйте своїми музичними проектами та мастерингом.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
                <ListFilter className="mr-2 h-4 w-4" />
                Фільтр
            </Button>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-[#673AB7] hover:bg-[#5E35B1] text-white">
                    <Plus className="mr-2 h-4 w-4" />
                    Новий проект
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Створити проект</DialogTitle>
                  <DialogDescription>
                    Дайте назву вашому новому проекту. Ви зможете додати треки пізніше.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Назва
                    </Label>
                    <Input
                      id="name"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="My Awesome EP"
                      className="col-span-3"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreateProject} disabled={isCreating} className="bg-[#673AB7] hover:bg-[#5E35B1]">
                    {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Створити
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

          </div>
        </div>
      </CardHeader>
      <CardContent>
        {projects.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
                <FolderPlus className="mx-auto h-12 w-12 opacity-50 mb-4" />
                <p>У вас ще немає проектів.</p>
                <p className="text-sm">Створіть перший проект, щоб почати.</p>
            </div>
        ) : (
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead>Назва проекту</TableHead>
                <TableHead>Треки</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Дата створення</TableHead>
                <TableHead className="text-right">Дії</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {projects.map((project) => (
                <TableRow key={project.id}>
                    <TableCell className="font-medium">
                        <Link href={`/dashboard/projects/${project.id}`} className="hover:underline text-primary font-semibold">
                            {project.name}
                        </Link>
                    </TableCell>
                    <TableCell>{project.tracks.length}</TableCell>
                    <TableCell>
                    <Badge 
                        variant={
                            project.status === 'Mastered' ? 'default' : 
                            project.status === 'In Progress' ? 'secondary' :
                            'outline'
                        }
                    >
                        {project.status}
                    </Badge>
                    </TableCell>
                    <TableCell>{project.createdAt}</TableCell>
                    <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={`/dashboard/projects/${project.id}`}>
                            Переглянути
                        </Link>
                    </Button>
                    </TableCell>
                </TableRow>
                ))}
            </TableBody>
            </Table>
        )}
      </CardContent>
    </Card>
  );
}
