"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { LayoutGrid, Music, Folder, Settings, LifeBuoy, Waves, Layers } from 'lucide-react';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

const navItems = [
  { href: '/dashboard', icon: LayoutGrid, label: 'Dashboard' },
  { href: '/dashboard/projects', icon: Folder, label: 'Projects' },
  { href: '/dashboard/tracks', icon: Music, label: 'Tracks' },
  { href: '/dashboard/atmos', icon: Layers, label: 'Atmos'},
  { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex w-64 flex-col fixed inset-y-0 z-50 border-r bg-card">
      <div className="flex h-full max-h-screen flex-col gap-y-2">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <Waves className="h-6 w-6 text-primary" />
            <span className="text-lg">AuraMaster</span>
          </Link>
        </div>
        <nav className="flex-1 px-4 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>
                  <Button
                    variant={pathname === item.href ? 'secondary' : 'ghost'}
                    className="w-full justify-start"
                  >
                    <item.icon className="mr-2 h-4 w-4" />
                    {item.label}
                  </Button>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto p-4">
          <div className="p-4 rounded-lg bg-muted">
            <h3 className="font-semibold text-sm">Need Help?</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Check out our documentation or contact support.
            </p>
            <Button variant="outline" size="sm" className="w-full mt-3">
              <LifeBuoy className="mr-2 h-4 w-4" />
              Support
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
