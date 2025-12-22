"use client";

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
import type { Project } from "@/lib/types";
import { FolderPlus, ListFilter } from "lucide-react";
import Link from 'next/link';

const projects: Project[] = [
    {
        id: 'proj-001',
        name: 'Midnight Bloom',
        tracks: [],
        createdAt: '2024-05-15',
        status: 'Mastered'
    },
    {
        id: 'proj-002',
        name: 'Echoes of the City',
        tracks: [],
        createdAt: '2024-05-20',
        status: 'In Progress'
    },
    {
        id: 'proj-003',
        name: 'Starlight EP',
        tracks: [],
        createdAt: '2024-06-01',
        status: 'In Progress'
    },
    {
        id: 'proj-004',
        name: 'Acoustic Sessions',
        tracks: [],
        createdAt: '2024-06-10',
        status: 'Archived'
    },
    {
        id: 'proj-005',
        name: 'Future Funk',
        tracks: [],
        createdAt: '2024-06-12',
        status: 'In Progress'
    }
];

export default function ProjectsPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>Проекти</CardTitle>
            <CardDescription>
              Тут знаходиться список ваших проектів для мастерингу.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
                <ListFilter className="mr-2 h-4 w-4" />
                Фільтр
            </Button>
            <Button>
                <FolderPlus className="mr-2 h-4 w-4" />
                Новий проект
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Назва проекту</TableHead>
              <TableHead>Треки</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Дата створення</TableHead>
              <TableHead>
                <span className="sr-only">Дії</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="font-medium">
                    <Link href="#" className="hover:underline">{project.name}</Link>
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
                <TableCell>
                  <Button variant="ghost" size="sm">
                    Переглянути
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
