"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  PlayCircle,
  ListMusic,
  Edit3,
  Sparkles,
  Disc3,
} from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/player', label: 'Audio Player', icon: PlayCircle },
  { href: '/playlist-generator', label: 'Playlist Generator', icon: ListMusic },
  { href: '/audio-editor', label: 'Audio Editor', icon: Edit3 },
  { href: '/auto-segue', label: 'Auto Segue', icon: Sparkles },
  { href: '/spinzr', label: 'Spinzr', icon: Disc3 },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <SidebarMenu className="p-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href} passHref legacyBehavior>
              <SidebarMenuButton
                asChild
                isActive={isActive}
                tooltip={{ children: item.label, className: "capitalize" }}
                className={cn(isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "")}
              >
                <a>
                  <Icon className="mr-3" />
                  <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                </a>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
