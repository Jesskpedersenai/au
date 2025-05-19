
"use client";

import type { ChangeEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, UploadCloud, Loader2, AlertTriangle, Save } from 'lucide-react';
import { detectSeguePoints, type DetectSeguePointsInput, type DetectSeguePointsOutput } from '@/ai/flows/auto-segue-points';
import { useToast } from '@/hooks/use-toast';

const LOCAL_STORAGE_KEY = 'radioAutomator_autoSegueData';

export default function AutoSegueDetector() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDataUri, setAudioDataUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<DetectSeguePointsOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [isSaved, setIsSaved] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type.startsWith('audio/')) {
        setAudioFile(file);
        setResults(null);
        setError(null);
        setIsSaved(false); // Reset saved state when new file is loaded
        const reader = new FileReader();
        reader.onload = (e) => {
          setAudioDataUri(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please select an audio file (e.g., MP3, WAV).",
          variant: "destructive",
        });
        setAudioFile(null);
        setAudioDataUri(null);
      }
    }
  };

  const handleDetectSeguePoints = async () => {
    if (!audioDataUri) {
      toast({ title: "No Audio File", description: "Please load an audio file first.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);
    setIsSaved(false);

    try {
      const input: DetectSeguePointsInput = { audioDataUri };
      const output = await detectSeguePoints(input);
      setResults(output);
      toast({ title: "Segue Points Detected", description: "AI analysis complete." });
    } catch (err: any) {
      console.error("Error detecting segue points:", err);
      setError(err.message || "An unknown error occurred during AI processing.");
      toast({ title: "Detection Failed", description: err.message || "Could not detect segue points.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveForEditor = () => {
    if (!results || !audioFile) {
      toast({ title: "No Results", description: "Please detect segue points first.", variant: "destructive" });
      return;
    }
    try {
      const existingDataString = localStorage.getItem(LOCAL_STORAGE_KEY);
      const existingData = existingDataString ? JSON.parse(existingDataString) : {};
      const newData = {
        ...existingData,
        [audioFile.name]: results,
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newData));
      toast({ title: "Results Saved", description: `Segue points for ${audioFile.name} saved for Audio Editor.` });
      setIsSaved(true);
    } catch (e) {
      console.error("Error saving to localStorage:", e);
      toast({ title: "Save Failed", description: "Could not save segue points to local storage.", variant: "destructive" });
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Auto Segue Detector</CardTitle>
        <CardDescription className="text-center">
          Upload an audio file and let AI detect optimal segue points.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label htmlFor="segue-audio-file" className="mb-2 block text-sm font-medium">Upload Audio File</Label>
           <div className="flex items-center space-x-2">
            <Input id="segue-audio-file" type="file" accept="audio/*" onChange={handleFileChange} className="flex-grow" />
             <Button variant="outline" size="icon" onClick={() => document.getElementById('segue-audio-file')?.click()} aria-label="Upload audio file">
                <UploadCloud className="h-5 w-5" />
              </Button>
          </div>
          {audioFile && <p className="text-sm text-muted-foreground mt-2">Selected: {audioFile.name}</p>}
        </div>

        <Button onClick={handleDetectSeguePoints} disabled={!audioDataUri || isLoading} className="w-full">
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          Detect Segue Points
        </Button>

        {error && (
          <div className="mt-4 p-4 bg-destructive/10 border border-destructive/50 text-destructive rounded-md flex items-start">
            <AlertTriangle className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-semibold">Error</h4>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {results && (
          <Card className="mt-6 bg-muted/30">
            <CardHeader>
              <CardTitle className="text-xl">Detection Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="font-medium">Intro Start:</span>
                <span>{results.introStart.toFixed(2)}s</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Intro End:</span>
                <span>{results.introEnd.toFixed(2)}s</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Outro Start:</span>
                <span>{results.outroStart.toFixed(2)}s</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Outro End:</span>
                <span>{results.outroEnd.toFixed(2)}s</span>
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={handleSaveForEditor} disabled={isSaved} className="w-full">
                <Save className="mr-2 h-4 w-4" />
                {isSaved ? 'Saved for Editor' : 'Save for Editor'}
              </Button>
            </CardFooter>
          </Card>
        )}
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground text-center w-full">
          AI processing may take some time depending on the audio file size and complexity.
        </p>
      </CardFooter>
    </Card>
  );
}
