import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PlayCircle, ListMusic, Edit3, Sparkles, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const modules = [
    { name: "Audio Player", description: "Play and control audio files.", icon: PlayCircle, href: "/player", color: "text-sky-500" },
    { name: "Playlist Generator", description: "Create playlists based on rules.", icon: ListMusic, href: "/playlist-generator", color: "text-emerald-500" },
    { name: "Audio Editor", description: "Edit audio files and set markers.", icon: Edit3, href: "/audio-editor", color: "text-amber-500" },
    { name: "Auto Segue", description: "AI-powered segue point detection.", icon: Sparkles, href: "/auto-segue", color: "text-purple-500" },
  ];

  return (
    <div className="container mx-auto">
      <Card className="mb-8 shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl font-bold">Welcome to RadioAutomator</CardTitle>
          <CardDescription className="text-lg">
            Your advanced solution for radio automation. Manage playback, generate playlists, edit audio, and utilize AI for optimal segues.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>
            Navigate through the modules using the sidebar to access different functionalities. This dashboard provides a quick overview and access to key features.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <Card key={module.name} className="hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xl font-medium">{module.name}</CardTitle>
                <Icon className={`h-6 w-6 ${module.color}`} />
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">{module.description}</p>
                <Link href={module.href} passHref>
                  <Button variant="outline" className="w-full">
                    Go to {module.name} <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
