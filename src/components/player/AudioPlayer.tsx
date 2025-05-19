
"use client";

import type { ChangeEvent } from 'react';
import { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Play, Pause, StopCircle, Volume2, VolumeX, UploadCloud, TimerOff, Waves } from 'lucide-react';
import type { Track } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const LOCAL_STORAGE_PLAYER_SEGUE_KEY = 'radioAutomator_playerSegueData';

interface PlayerSpecificState {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  outroEndTime?: number; 
  autoStartedByA: boolean; 
}

interface PlayerState {
  audioRef: React.RefObject<HTMLAudioElement>;
  playerSpecificState: PlayerSpecificState;
  setPlayerSpecificState: React.Dispatch<React.SetStateAction<PlayerSpecificState>>;
}

export default function AudioPlayer() {
  const audioRefA = useRef<HTMLAudioElement>(null);
  const audioRefB = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  const initialPlayerSpecificState: PlayerSpecificState = {
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.75,
    isMuted: false,
    outroEndTime: 0, 
    autoStartedByA: false,
  };

  const [playerAState, setPlayerAState] = useState<PlayerSpecificState>({ ...initialPlayerSpecificState });
  const [playerBState, setPlayerBState] = useState<PlayerSpecificState>({ ...initialPlayerSpecificState, outroEndTime: undefined });

  // Effect for Player A to save outroEndTime to localStorage
  useEffect(() => {
    if (playerAState.currentTrack && typeof playerAState.outroEndTime === 'number') {
      try {
        const existingDataString = localStorage.getItem(LOCAL_STORAGE_PLAYER_SEGUE_KEY);
        const existingData = existingDataString ? JSON.parse(existingDataString) : {};
        const newData = {
          ...existingData,
          [playerAState.currentTrack.id]: { outroEndTime: playerAState.outroEndTime },
        };
        localStorage.setItem(LOCAL_STORAGE_PLAYER_SEGUE_KEY, JSON.stringify(newData));
      } catch (e) {
        console.error("Error saving Player A outroEndTime to localStorage:", e);
      }
    }
  }, [playerAState.outroEndTime, playerAState.currentTrack]);


  const formatTime = (time: number) => {
    if (isNaN(time) || time === Infinity) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const createPlayerHandlers = (
    playerRef: React.RefObject<HTMLAudioElement>,
    playerState: PlayerSpecificState,
    setPlayerState: React.Dispatch<React.SetStateAction<PlayerSpecificState>>,
    isPlayerA: boolean = false,
    otherPlayerRef?: React.RefObject<HTMLAudioElement>,
    otherPlayerState?: PlayerSpecificState,
    setOtherPlayerState?: React.Dispatch<React.SetStateAction<PlayerSpecificState>>,
    otherPlayerHandlers?: any 
  ) => {
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        if (file.type.startsWith('audio/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const newTrack: Track = {
              id: file.name, // Using file.name as ID for localStorage key
              title: file.name.replace(/\.[^/.]+$/, ""),
              artist: "Unknown Artist",
              duration: 0, 
              filePath: e.target?.result as string,
              dataUrl: e.target?.result as string,
            };

            let loadedOutroEndTime = 0;
            if (isPlayerA) {
              try {
                const allSegueDataString = localStorage.getItem(LOCAL_STORAGE_PLAYER_SEGUE_KEY);
                if (allSegueDataString) {
                  const allSegueData = JSON.parse(allSegueDataString);
                  const fileSegueData = allSegueData[newTrack.id];
                  if (fileSegueData && typeof fileSegueData.outroEndTime === 'number') {
                    loadedOutroEndTime = fileSegueData.outroEndTime;
                  }
                }
              } catch (e) {
                console.error("Error reading Player A outroEndTime from localStorage:", e);
              }
            }
            
            setPlayerState(prev => ({ 
              ...prev, 
              currentTrack: newTrack, 
              currentTime: 0, 
              duration: 0, 
              isPlaying: false,
              outroEndTime: isPlayerA ? loadedOutroEndTime : undefined, 
              autoStartedByA: !isPlayerA ? false : prev.autoStartedByA, 
            }));

            if (playerRef.current) {
              playerRef.current.src = newTrack.dataUrl!;
              playerRef.current.load(); 
            }
            if (isPlayerA && setOtherPlayerState) {
              setOtherPlayerState(prev => ({ ...prev, autoStartedByA: false }));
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
      if (!playerRef.current || !playerState.currentTrack) return;
      if (playerState.isPlaying) {
        playerRef.current.pause();
      } else {
        playerRef.current.play().catch(err => {
          console.error("Playback failed:", err);
          toast({ title: "Playback Error", description: "Could not play audio.", variant: "destructive" });
        });
      }
      setPlayerState(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
    };

    const handleStop = () => {
      if (!playerRef.current) return;
      playerRef.current.pause();
      playerRef.current.currentTime = 0;
      setPlayerState(prev => ({ 
        ...prev, 
        isPlaying: false, 
        currentTime: 0,
        autoStartedByA: !isPlayerA ? false : prev.autoStartedByA 
      }));
    };

    const handleTimeUpdate = () => {
      if (!playerRef.current) return;
      const currentTime = playerRef.current.currentTime;
      setPlayerState(prev => ({ ...prev, currentTime }));

      if (isPlayerA && playerState.outroEndTime && playerState.outroEndTime > 0 && currentTime >= playerState.outroEndTime) {
        if (otherPlayerRef?.current && otherPlayerState?.currentTrack && !otherPlayerState.isPlaying && !otherPlayerState.autoStartedByA && otherPlayerHandlers) {
          otherPlayerHandlers.togglePlayPause(); 
          if(setOtherPlayerState) {
            setOtherPlayerState(prev => ({ ...prev, autoStartedByA: true }));
          }
        }
      }
    };

    const handleLoadedMetadata = () => {
      if (!playerRef.current) return;
      const duration = playerRef.current!.duration;
      setPlayerState(prev => ({ ...prev, duration: duration }));
      if (playerState.isPlaying && playerRef.current.paused) {
        playerRef.current.play().catch(err => console.error("Playback failed after metadata:", err));
      }
       // Re-validate outroEndTime if it was loaded before duration was known
      if (isPlayerA && playerState.outroEndTime && duration > 0 && playerState.outroEndTime > duration) {
        setPlayerState(prev => ({ ...prev, outroEndTime: duration }));
      }
    };

    const handleSeek = (value: number[]) => {
      if (!playerRef.current || !playerState.currentTrack) return;
      const newTime = value[0];
      playerRef.current.currentTime = newTime;
      setPlayerState(prev => ({ ...prev, currentTime: newTime }));
    };

    const handleVolumeChange = (value: number[]) => {
      if (!playerRef.current) return;
      const newVolume = value[0];
      setPlayerState(prev => ({ ...prev, volume: newVolume, isMuted: newVolume === 0 }));
      playerRef.current.volume = newVolume;
    };

    const toggleMute = () => {
      if (!playerRef.current) return;
      if (playerState.isMuted) {
        const newVolume = playerState.volume > 0 ? playerState.volume : 0.1; 
        playerRef.current.volume = newVolume;
        setPlayerState(prev => ({ ...prev, isMuted: false, volume: newVolume }));
      } else {
        playerRef.current.volume = 0;
        setPlayerState(prev => ({ ...prev, isMuted: true }));
      }
    };

    const handleOutroEndTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
      if (!isPlayerA || !playerState.currentTrack) return;
      let time = parseFloat(event.target.value);
      if (isNaN(time)) time = 0; // Default to 0 if input is invalid
      
      // Ensure time is within valid bounds (0 to duration)
      time = Math.max(0, time);
      if (playerState.duration > 0) {
        time = Math.min(time, playerState.duration);
      }
      
      setPlayerState(prev => ({ ...prev, outroEndTime: time }));
    };
    
    return {
      handleFileChange,
      togglePlayPause,
      handleStop,
      handleTimeUpdate,
      handleLoadedMetadata,
      handleSeek,
      handleVolumeChange,
      toggleMute,
      handleOutroEndTimeChange,
    };
  };

  const handlersB = createPlayerHandlers(audioRefB, playerBState, setPlayerBState, false);
  const handlersA = createPlayerHandlers(audioRefA, playerAState, setPlayerAState, true, audioRefB, playerBState, setPlayerBState, handlersB);


  const renderPlayerUI = (
    title: string,
    playerRef: React.RefObject<HTMLAudioElement>,
    playerState: PlayerSpecificState,
    handlers: ReturnType<typeof createPlayerHandlers>,
    playerId: string,
    isPlayerA: boolean = false
  ) => (
    <Card className="flex-1 min-w-[300px] md:min-w-[380px] shadow-md flex flex-col">
      <CardHeader>
        <CardTitle className="text-xl text-center">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 flex-grow">
        <div>
          <Label htmlFor={`audio-file-input-${playerId}`} className="mb-2 block text-sm font-medium">Load Audio File</Label>
          <div className="flex items-center space-x-2">
            <Input id={`audio-file-input-${playerId}`} type="file" accept="audio/*" onChange={handlers.handleFileChange} className="flex-grow" />
            <Button variant="outline" size="icon" onClick={() => document.getElementById(`audio-file-input-${playerId}`)?.click()} aria-label="Upload audio file">
              <UploadCloud className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {playerState.currentTrack && (
          <div className="text-center">
            <p className="text-md font-semibold truncate" title={playerState.currentTrack.title}>{playerState.currentTrack.title}</p>
            <p className="text-xs text-muted-foreground">{playerState.currentTrack.artist}</p>
          </div>
        )}

        <audio
          ref={playerRef}
          onTimeUpdate={handlers.handleTimeUpdate}
          onLoadedMetadata={handlers.handleLoadedMetadata}
          onEnded={() => handlers.handleStop()} 
          className="hidden"
        />

        <div className="space-y-1">
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>{formatTime(playerState.currentTime)}</span>
            <span>{formatTime(playerState.duration)}</span>
          </div>
          <Slider
            value={[playerState.currentTime]}
            max={playerState.duration || 0}
            step={0.1}
            onValueChange={handlers.handleSeek}
            disabled={!playerState.currentTrack || playerState.duration === 0}
            aria-label={`Seek audio track for ${title}`}
          />
        </div>
        
        {/* Waveform Placeholder */}
        <div className="bg-muted/50 rounded-lg p-2 flex items-center justify-center min-h-[60px] my-3">
          {playerState.currentTrack ? (
            <Image
              src={`https://placehold.co/600x100.png/E0E0E0/B0B0B0?text=Waveform+${playerId.toUpperCase()}`}
              alt={`Waveform placeholder for ${title}`}
              width={600}
              height={100}
              className="rounded-md w-full h-auto max-h-[80px] object-contain"
              data-ai-hint="waveform audio"
            />
          ) : (
            <div className="text-center text-muted-foreground text-sm">
              <Waves className="h-8 w-8 mx-auto mb-1" />
              <p>Load audio to see waveform</p>
            </div>
          )}
        </div>


        <div className="flex justify-center items-center space-x-3">
          <Button onClick={handlers.togglePlayPause} disabled={!playerState.currentTrack} size="default" aria-label={playerState.isPlaying ? "Pause" : "Play"}>
            {playerState.isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </Button>
          <Button onClick={handlers.handleStop} disabled={!playerState.currentTrack} variant="outline" size="default" aria-label="Stop">
            <StopCircle className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex items-center space-x-2">
          <Button onClick={handlers.toggleMute} variant="ghost" size="icon" aria-label={playerState.isMuted ? "Unmute" : "Mute"}>
            {playerState.isMuted || playerState.volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
          <Slider
            value={[playerState.isMuted ? 0 : playerState.volume]}
            max={1}
            step={0.01}
            onValueChange={handlers.handleVolumeChange}
            className="w-full"
            aria-label={`Volume control for ${title}`}
          />
        </div>
        
        {isPlayerA && playerState.currentTrack && (
          <div>
            <Label htmlFor={`outro-end-time-${playerId}`} className="mb-1 block text-sm font-medium">Outro End Time (s)</Label>
            <div className="flex items-center space-x-2">
             <TimerOff className="h-4 w-4 text-muted-foreground" />
              <Input 
                id={`outro-end-time-${playerId}`} 
                type="number" 
                step="0.1" 
                value={playerState.outroEndTime === undefined || playerState.outroEndTime === null ? '' : playerState.outroEndTime}
                onChange={handlers.handleOutroEndTimeChange} 
                className="flex-grow"
                placeholder="e.g., 175.5"
                disabled={!playerState.currentTrack || playerState.duration === 0}
              />
            </div>
             {playerState.outroEndTime !== undefined && playerState.duration > 0 && playerState.outroEndTime > playerState.duration && (
              <p className="text-xs text-destructive mt-1">Outro time cannot exceed track duration ({formatTime(playerState.duration)}).</p>
            )}
          </div>
        )}

      </CardContent>
       <CardFooter className="justify-center pt-4 min-h-[52px] mt-auto"> 
         {!playerState.currentTrack && <p className="text-xs text-muted-foreground">Load an audio file.</p>}
         {isPlayerA && playerState.currentTrack && playerState.outroEndTime && playerState.outroEndTime > 0 && (
           <p className="text-xs text-muted-foreground">Player B starts at {formatTime(playerState.outroEndTime)}.</p>
         )}
         {!isPlayerA && playerState.autoStartedByA && (
            <p className="text-xs text-accent">Auto-started by Player A.</p>
         )}
      </CardFooter>
    </Card>
  );

  return (
    <Card className="w-full max-w-4xl xl:max-w-6xl mx-auto shadow-xl"> {/* Increased max-width */}
      <CardHeader>
        <CardTitle className="text-2xl text-center">Dual Audio Player</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 md:space-y-0 md:flex md:flex-wrap md:justify-center md:gap-6">
        {renderPlayerUI("Player A", audioRefA, playerAState, handlersA, "a", true)}
        {renderPlayerUI("Player B", audioRefB, playerBState, handlersB, "b", false)}
      </CardContent>
      <CardFooter className="justify-center pt-6">
         <p className="text-sm text-muted-foreground">Load audio. Set "Outro End Time" for Player A to auto-start Player B. Outro time is saved per file for Player A.</p>
      </CardFooter>
    </Card>
  );
}

