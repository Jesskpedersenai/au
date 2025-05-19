"use client";

import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Playlist, Track } from '@/lib/types';
import { generatePlaylist as generatePlaylistService } from '@/lib/playlistService';
import { ListMusic, Clock, UserCircle, Music2 } from 'lucide-react';
import Image from 'next/image';

export default function PlaylistGenerator() {
  const [numberOfTracks, setNumberOfTracks] = useState(5);
  const [generatedPlaylist, setGeneratedPlaylist] = useState<Playlist | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const playlist = generatePlaylistService({ numberOfTracks });
    setGeneratedPlaylist(playlist);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Playlist Generation Rules</CardTitle>
          <CardDescription>Specify parameters to generate your playlist.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="numberOfTracks">Number of Tracks</Label>
              <Input
                id="numberOfTracks"
                type="number"
                value={numberOfTracks}
                onChange={(e) => setNumberOfTracks(Math.max(1, parseInt(e.target.value, 10)))}
                min="1"
                max={20} // Max for mock
                className="mt-1"
              />
            </div>
            {/* Add more rule inputs here in a real system */}
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full md:w-auto">
              <ListMusic className="mr-2 h-4 w-4" /> Generate Playlist
            </Button>
          </CardFooter>
        </form>
      </Card>

      {generatedPlaylist && (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">{generatedPlaylist.name}</CardTitle>
            <CardDescription>{generatedPlaylist.description}</CardDescription>
          </CardHeader>
          <CardContent>
            {generatedPlaylist.tracks.length > 0 ? (
              <ScrollArea className="h-[400px] rounded-md border p-4">
                <ul className="space-y-3">
                  {generatedPlaylist.tracks.map((track, index) => (
                    <li key={track.id} className="flex items-center p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                      <Image 
                        src={track.coverArt || `https://placehold.co/40x40.png/000000/FFFFFF?text=${track.title.charAt(0)}`} 
                        alt={track.title}
                        width={40} 
                        height={40} 
                        className="rounded-md mr-4"
                        data-ai-hint="album art"
                      />
                      <div className="flex-grow">
                        <p className="font-semibold">{index + 1}. {track.title}</p>
                        <p className="text-sm text-muted-foreground flex items-center">
                          <UserCircle className="h-4 w-4 mr-1" /> {track.artist}
                        </p>
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center">
                        <Clock className="h-4 w-4 mr-1" /> {formatDuration(track.duration)}
                      </div>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                <Music2 className="mx-auto h-12 w-12 mb-2" />
                No tracks in this playlist. Try generating with different rules.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
