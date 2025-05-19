"use client";

import type { ChangeEvent } from 'react';
import { useState, useRef } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { AudioFile, Marker } from '@/lib/types';
import { Waves, PlusCircle, Trash2, Tag, UploadCloud } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AudioEditor() {
  const [audioFile, setAudioFile] = useState<AudioFile | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [fadeInTime, setFadeInTime] = useState(0);
  const [fadeOutTime, setFadeOutTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  const [newMarkerTime, setNewMarkerTime] = useState('');
  const [newMarkerLabel, setNewMarkerLabel] = useState('');

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('audio/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          setAudioFile({
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: dataUrl,
          });
          if (audioRef.current) {
            audioRef.current.src = dataUrl;
            audioRef.current.onloadedmetadata = () => {
              if(audioRef.current) {
                setAudioFile(prev => prev ? {...prev, duration: audioRef.current!.duration} : null);
                // Default fade out to near end if not set, or if longer than duration
                if(fadeOutTime === 0 || fadeOutTime > audioRef.current!.duration) {
                  setFadeOutTime(Math.max(0, audioRef.current!.duration - 5)); // e.g., 5s before end
                }
              }
            };
          }
          // Reset editor state for new file
          setMarkers([]);
          setFadeInTime(0);
          // Fade out time will be set onloadedmetadata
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
  
  const addMarker = () => {
    const time = parseFloat(newMarkerTime);
    if (isNaN(time) || time < 0 || (audioFile?.duration && time > audioFile.duration)) {
      toast({ title: "Invalid Marker Time", description: "Please enter a valid time within the audio duration.", variant: "destructive" });
      return;
    }
    if (!newMarkerLabel.trim()) {
      toast({ title: "Invalid Marker Label", description: "Please enter a label for the marker.", variant: "destructive" });
      return;
    }

    const newMarker: Marker = {
      id: `marker-${Date.now()}`,
      time,
      label: newMarkerLabel,
      type: 'segue', // Default type
    };
    setMarkers([...markers, newMarker].sort((a, b) => a.time - b.time));
    setNewMarkerTime('');
    setNewMarkerLabel('');
    toast({ title: "Marker Added", description: `Marker "${newMarkerLabel}" at ${time}s.` });
  };

  const removeMarker = (id: string) => {
    setMarkers(markers.filter(marker => marker.id !== id));
    toast({ title: "Marker Removed", variant: "destructive" });
  };

  const handleFadeInTimeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioFile?.duration && time > audioFile.duration) {
      setFadeInTime(audioFile.duration);
    } else if (time < 0) {
      setFadeInTime(0);
    }
    else {
      setFadeInTime(time);
    }
  };

  const handleFadeOutTimeChange = (e: ChangeEvent<HTMLInputElement>) => {
     const time = parseFloat(e.target.value);
    if (audioFile?.duration && time > audioFile.duration) {
      setFadeOutTime(audioFile.duration);
    } else if (time < 0) {
      setFadeOutTime(0);
    }
     else {
      setFadeOutTime(time);
    }
  };
  
  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${min}:${sec}`;
  };


  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <audio ref={audioRef} className="hidden" />
      <Card className="lg:col-span-2 shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl">Audio Editor</CardTitle>
          <CardDescription>Load an audio file to edit fade points and add markers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="audio-editor-file-input" className="mb-2 block text-sm font-medium">Load Audio File</Label>
             <div className="flex items-center space-x-2">
              <Input id="audio-editor-file-input" type="file" accept="audio/*" onChange={handleFileChange} className="flex-grow" />
              <Button variant="outline" size="icon" onClick={() => document.getElementById('audio-editor-file-input')?.click()} aria-label="Upload audio file">
                <UploadCloud className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {audioFile && (
            <>
              <p className="text-center font-medium">{audioFile.name} ({audioFile.duration ? formatTime(audioFile.duration) : 'Loading duration...'})</p>
              <div className="bg-muted rounded-lg p-4 flex items-center justify-center min-h-[200px]">
                <Image
                  src="https://placehold.co/800x200/E0E0E0/B0B0B0.png?text=Interactive+Waveform+Placeholder"
                  alt="Waveform placeholder"
                  width={800}
                  height={200}
                  className="rounded-md w-full h-auto max-h-[200px] object-contain"
                  data-ai-hint="waveform audio"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fade-in-time">Fade In End Time (seconds)</Label>
                  <Input id="fade-in-time" type="number" step="0.1" value={fadeInTime} onChange={handleFadeInTimeChange} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="fade-out-time">Fade Out Start Time (seconds)</Label>
                  <Input id="fade-out-time" type="number" step="0.1" value={fadeOutTime} onChange={handleFadeOutTimeChange} className="mt-1" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center">Simulated fade points. Actual audio processing not implemented.</p>
            </>
          )}
           {!audioFile && (
             <div className="text-center py-10 text-muted-foreground">
                <Waves className="mx-auto h-16 w-16 mb-4" />
                <p>Load an audio file to start editing.</p>
            </div>
           )}
        </CardContent>
      </Card>

      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-xl">Markers</CardTitle>
          <CardDescription>Add and manage segue points or other markers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {audioFile ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="marker-time">Time (seconds)</Label>
                <Input id="marker-time" type="number" step="0.1" placeholder="e.g., 30.5" value={newMarkerTime} onChange={(e) => setNewMarkerTime(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="marker-label">Label</Label>
                <Input id="marker-label" type="text" placeholder="e.g., Segue Point 1" value={newMarkerLabel} onChange={(e) => setNewMarkerLabel(e.target.value)} />
              </div>
              <Button onClick={addMarker} className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" /> Add Marker
              </Button>

              {markers.length > 0 && (
                <ScrollArea className="h-[200px] rounded-md border p-2 mt-4">
                  <ul className="space-y-2">
                    {markers.map(marker => (
                      <li key={marker.id} className="flex justify-between items-center p-2 bg-muted/50 rounded hover:bg-muted">
                        <div>
                          <p className="font-medium">{marker.label}</p>
                          <p className="text-xs text-muted-foreground">Time: {marker.time}s</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => removeMarker(marker.id)} aria-label="Remove marker">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              )}
              {markers.length === 0 && (
                 <p className="text-sm text-muted-foreground text-center pt-4">No markers added yet.</p>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              <Tag className="mx-auto h-12 w-12 mb-2" />
              Load an audio file to manage markers.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
