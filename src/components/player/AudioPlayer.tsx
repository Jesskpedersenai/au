"use client";

import type { ChangeEvent, SyntheticEvent } from 'react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Play, Pause, StopCircle, Volume2, VolumeX, UploadCloud } from 'lucide-react';
import type { AudioFile, Track } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

export default function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [isMuted, setIsMuted] = useState(false);
  const { toast } = useToast();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('audio/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const newTrack: Track = {
            id: file.name, // Use file name as ID for simplicity
            title: file.name.replace(/\.[^/.]+$/, ""), // Remove extension for title
            artist: "Unknown Artist",
            duration: 0, // Will be updated on loadedmetadata
            filePath: e.target?.result as string,
            dataUrl: e.target?.result as string,
          };
          setCurrentTrack(newTrack);
          if (audioRef.current) {
            audioRef.current.src = newTrack.dataUrl!;
            audioRef.current.load();
            // Autoplay can be enabled here if desired, but usually better to let user initiate
            // audioRef.current.play().then(() => setIsPlaying(true)).catch(err => console.error("Autoplay failed:", err));
          }
        };
        reader.readAsDataURL(file);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select an audio file.",
          variant: "destructive",
        });
      }
    }
  };

  const togglePlayPause = () => {
    if (!audioRef.current || !currentTrack) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(err => {
        console.error("Playback failed:", err);
        toast({ title: "Playback Error", description: "Could not play audio.", variant: "destructive" });
      });
    }
    setIsPlaying(!isPlaying);
  };

  const handleStop = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    setCurrentTime(audioRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    setDuration(audioRef.current.duration);
    // If track was just loaded and meant to play
    if (isPlaying && audioRef.current.paused) {
        audioRef.current.play().catch(err => console.error("Playback failed after metadata:", err));
    }
  };

  const handleSeek = (value: number[]) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = value[0];
    setCurrentTime(value[0]);
  };

  const handleVolumeChange = (value: number[]) => {
    if (!audioRef.current) return;
    const newVolume = value[0];
    setVolume(newVolume);
    audioRef.current.volume = newVolume;
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.volume = volume > 0 ? volume : 0.1; // Restore previous or small volume
      setIsMuted(false);
    } else {
      audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Audio Player</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label htmlFor="audio-file-input" className="mb-2 block text-sm font-medium">Load Audio File</Label>
          <div className="flex items-center space-x-2">
            <Input id="audio-file-input" type="file" accept="audio/*" onChange={handleFileChange} className="flex-grow" />
            <Button variant="outline" size="icon" onClick={() => document.getElementById('audio-file-input')?.click()} aria-label="Upload audio file">
              <UploadCloud className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {currentTrack && (
          <div className="text-center">
            <p className="text-lg font-semibold">{currentTrack.title}</p>
            <p className="text-sm text-muted-foreground">{currentTrack.artist}</p>
          </div>
        )}

        <audio
          ref={audioRef}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />

        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
          <Slider
            value={[currentTime]}
            max={duration || 0}
            step={1}
            onValueChange={handleSeek}
            disabled={!currentTrack}
            aria-label="Seek audio track"
          />
        </div>

        <div className="flex justify-center items-center space-x-4">
          <Button onClick={togglePlayPause} disabled={!currentTrack} size="lg" aria-label={isPlaying ? "Pause" : "Play"}>
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
          <Button onClick={handleStop} disabled={!currentTrack} variant="outline" size="lg" aria-label="Stop">
            <StopCircle className="h-6 w-6" />
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <Button onClick={toggleMute} variant="ghost" size="icon" aria-label={isMuted ? "Unmute" : "Mute"}>
            {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </Button>
          <Slider
            value={[isMuted ? 0 : volume]}
            max={1}
            step={0.01}
            onValueChange={handleVolumeChange}
            className="w-full"
            aria-label="Volume control"
          />
        </div>
      </CardContent>
      <CardFooter className="justify-center">
         {!currentTrack && <p className="text-sm text-muted-foreground">Load an audio file to begin playback.</p>}
      </CardFooter>
    </Card>
  );
}
