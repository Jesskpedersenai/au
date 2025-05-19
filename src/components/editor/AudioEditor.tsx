
"use client";

import type { ChangeEvent } from 'react';
import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { AudioFile, Marker } from '@/lib/types';
import type { DetectSeguePointsOutput } from '@/ai/flows/auto-segue-points';
import { Waves, PlusCircle, Trash2, Tag, UploadCloud, SparklesIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const LOCAL_STORAGE_KEY_AUTO_SEGUE = 'radioAutomator_autoSegueData';

export default function AudioEditor() {
  const [audioFile, setAudioFile] = useState<AudioFile | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [fadeInTime, setFadeInTime] = useState(0);
  const [fadeOutTime, setFadeOutTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  const [newMarkerTime, setNewMarkerTime] = useState('');
  const [newMarkerLabel, setNewMarkerLabel] = useState('');

  const [aiSeguePoints, setAiSeguePoints] = useState<DetectSeguePointsOutput | null>(null);
  const [aiPointsApplied, setAiPointsApplied] = useState(false);

  useEffect(() => {
    if (audioFile?.name) {
      try {
        const allSegueDataString = localStorage.getItem(LOCAL_STORAGE_KEY_AUTO_SEGUE);
        if (allSegueDataString) {
          const allSegueData = JSON.parse(allSegueDataString);
          const fileSegueData = allSegueData[audioFile.name];
          if (fileSegueData) {
            setAiSeguePoints(fileSegueData);
            setAiPointsApplied(false); // Reset applied state for new file or re-load
          } else {
            setAiSeguePoints(null);
          }
        } else {
          setAiSeguePoints(null);
        }
      } catch (e) {
        console.error("Error reading AI segue points from localStorage:", e);
        setAiSeguePoints(null);
      }
    } else {
      setAiSeguePoints(null);
    }
  }, [audioFile]);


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
                if(fadeOutTime === 0 || (audioRef.current.duration > 0 && fadeOutTime > audioRef.current!.duration)) {
                  setFadeOutTime(Math.max(0, audioRef.current!.duration - 5)); 
                }
              }
            };
          }
          setMarkers([]);
          setFadeInTime(0);
          // aiSeguePoints will be checked by useEffect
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
  
  const addMarkerToList = (time: number, label: string, type: Marker['type']) => {
    const newMarker: Marker = {
      id: `marker-${type}-${Date.now()}`,
      time,
      label,
      type,
    };
    setMarkers(prevMarkers => [...prevMarkers, newMarker].sort((a, b) => a.time - b.time));
  };
  
  const addManualMarker = () => {
    const time = parseFloat(newMarkerTime);
    if (isNaN(time) || time < 0 || (audioFile?.duration && time > audioFile.duration)) {
      toast({ title: "Invalid Marker Time", description: "Please enter a valid time within the audio duration.", variant: "destructive" });
      return;
    }
    if (!newMarkerLabel.trim()) {
      toast({ title: "Invalid Marker Label", description: "Please enter a label for the marker.", variant: "destructive" });
      return;
    }
    addMarkerToList(time, newMarkerLabel, 'segue'); // Default type for manual markers
    setNewMarkerTime('');
    setNewMarkerLabel('');
    toast({ title: "Marker Added", description: `Marker "${newMarkerLabel}" at ${time}s.` });
  };

  const removeMarker = (id: string) => {
    setMarkers(markers.filter(marker => marker.id !== id));
    toast({ title: "Marker Removed", variant: "destructive" });
  };

  const applyAiSegueMarkers = () => {
    if (!aiSeguePoints) return;

    const pointsToApply = [
      { time: aiSeguePoints.introStart, label: 'AI Intro Start', type: 'intro-start' as Marker['type'] },
      { time: aiSeguePoints.introEnd, label: 'AI Intro End', type: 'intro-end' as Marker['type'] },
      { time: aiSeguePoints.outroStart, label: 'AI Outro Start', type: 'outro-start' as Marker['type'] },
      { time: aiSeguePoints.outroEnd, label: 'AI Outro End', type: 'outro-end' as Marker['type'] },
    ];

    let appliedCount = 0;
    pointsToApply.forEach(point => {
      // Check if a similar AI marker already exists to avoid duplicates if button is spammed
      // Simple check based on type and time
      const exists = markers.some(m => m.type === point.type && m.time === point.time && m.label.startsWith('AI'));
      if (!exists) {
        addMarkerToList(point.time, point.label, point.type);
        appliedCount++;
      }
    });
    
    if (appliedCount > 0) {
      toast({ title: "AI Markers Applied", description: `${appliedCount} AI-detected segue points added as markers.` });
    } else {
      toast({ title: "AI Markers Already Applied", description: `The AI markers seem to be already present.`, variant: "default" });
    }
    setAiPointsApplied(true); // Mark as applied to potentially disable button or change UI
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
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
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
            
              {aiSeguePoints && (
                <Card className="mt-4 border-accent">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center text-accent">
                      <SparklesIcon className="mr-2 h-5 w-5" /> AI Segue Points Found
                    </CardTitle>
                    <CardDescription>
                      AI-detected segue points are available for {audioFile.name}.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm space-y-1 pb-3">
                    <p>Intro: {aiSeguePoints.introStart.toFixed(2)}s - {aiSeguePoints.introEnd.toFixed(2)}s</p>
                    <p>Outro: {aiSeguePoints.outroStart.toFixed(2)}s - {aiSeguePoints.outroEnd.toFixed(2)}s</p>
                  </CardContent>
                  <CardFooter>
                    <Button onClick={applyAiSegueMarkers} disabled={aiPointsApplied} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                       {aiPointsApplied ? 'AI Markers Applied' : 'Apply AI Markers'}
                    </Button>
                  </CardFooter>
                </Card>
              )}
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
              <Button onClick={addManualMarker} className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" /> Add Marker
              </Button>

              {markers.length > 0 && (
                <ScrollArea className="h-[200px] rounded-md border p-2 mt-4">
                  <ul className="space-y-2">
                    {markers.map(marker => (
                      <li key={marker.id} className="flex justify-between items-center p-2 bg-muted/50 rounded hover:bg-muted">
                        <div>
                          <p className="font-medium">{marker.label} <span className="text-xs text-muted-foreground">({marker.type})</span></p>
                          <p className="text-xs text-muted-foreground">Time: {formatTime(marker.time)}</p>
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
