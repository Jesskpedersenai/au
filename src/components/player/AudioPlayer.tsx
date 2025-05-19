
"use client";

import type { ChangeEvent } from 'react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Play, Pause, StopCircle, Volume2, VolumeX, UploadCloud, TimerOff } from 'lucide-react';
import type { Track } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

interface PlayerSpecificState {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  outroEndTime: number; // Specific to Player A for triggering Player B
  autoStartedByA: boolean; // Specific to Player B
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
  const [playerBState, setPlayerBState] = useState<PlayerSpecificState>({ ...initialPlayerSpecificState, outroEndTime: undefined }); // outroEndTime not used for B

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
    // For Player A to trigger Player B
    otherPlayerRef?: React.RefObject<HTMLAudioElement>,
    otherPlayerState?: PlayerSpecificState,
    setOtherPlayerState?: React.Dispatch<React.SetStateAction<PlayerSpecificState>>,
    otherPlayerHandlers?: any // simplified type for other player's handlers
  ) => {
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        if (file.type.startsWith('audio/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const newTrack: Track = {
              id: file.name,
              title: file.name.replace(/\.[^/.]+$/, ""),
              artist: "Unknown Artist",
              duration: 0, // Will be updated onLoadedMetadata
              filePath: e.target?.result as string,
              dataUrl: e.target?.result as string,
            };
            setPlayerState(prev => ({ 
              ...prev, 
              currentTrack: newTrack, 
              currentTime: 0, 
              duration: 0, 
              isPlaying: false,
              outroEndTime: isPlayerA ? 0 : undefined, // Reset outro time for Player A
              autoStartedByA: !isPlayerA ? false : prev.autoStartedByA, // Reset autoStart for Player B
            }));
            if (playerRef.current) {
              playerRef.current.src = newTrack.dataUrl!;
              playerRef.current.load(); // Important to load the new source
            }
            // If Player A loads a new file, ensure Player B can be auto-started again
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
        autoStartedByA: !isPlayerA ? false : prev.autoStartedByA // Reset for Player B if stopped
      }));
    };

    const handleTimeUpdate = () => {
      if (!playerRef.current) return;
      setPlayerState(prev => ({ ...prev, currentTime: playerRef.current!.currentTime }));

      if (isPlayerA && playerState.outroEndTime > 0 && playerRef.current.currentTime >= playerState.outroEndTime) {
        if (otherPlayerRef?.current && otherPlayerState?.currentTrack && !otherPlayerState.isPlaying && !otherPlayerState.autoStartedByA && otherPlayerHandlers) {
          otherPlayerHandlers.togglePlayPause(); // Start Player B
          if(setOtherPlayerState) {
            setOtherPlayerState(prev => ({ ...prev, autoStartedByA: true }));
          }
        }
      }
    };

    const handleLoadedMetadata = () => {
      if (!playerRef.current) return;
      setPlayerState(prev => ({ ...prev, duration: playerRef.current!.duration }));
      if (playerState.isPlaying && playerRef.current.paused) {
        playerRef.current.play().catch(err => console.error("Playback failed after metadata:", err));
      }
    };

    const handleSeek = (value: number[]) => {
      if (!playerRef.current || !playerState.currentTrack) return;
      playerRef.current.currentTime = value[0];
      setPlayerState(prev => ({ ...prev, currentTime: value[0] }));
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
        const newVolume = playerState.volume > 0 ? playerState.volume : 0.1; // Ensure volume is not 0 if unmuting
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
      if (isNaN(time)) time = 0;
      if (playerState.duration > 0) {
        time = Math.min(time, playerState.duration); // Cap at duration
      }
      time = Math.max(0, time); // Ensure non-negative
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

  const handlersB = createPlayerHandlers(audioRefB, playerBState, setPlayerBState);
  const handlersA = createPlayerHandlers(audioRefA, playerAState, setPlayerAState, true, audioRefB, playerBState, setPlayerBState, handlersB);


  const renderPlayerUI = (
    title: string,
    playerRef: React.RefObject<HTMLAudioElement>,
    playerState: PlayerSpecificState,
    handlers: ReturnType<typeof createPlayerHandlers>,
    playerId: string,
    isPlayerA: boolean = false
  ) => (
    <Card className="flex-1 min-w-[300px] md:min-w-[350px] shadow-md">
      <CardHeader>
        <CardTitle className="text-xl text-center">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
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
                value={playerState.outroEndTime === undefined ? '' : playerState.outroEndTime}
                onChange={handlers.handleOutroEndTimeChange} 
                className="flex-grow"
                placeholder="e.g., 175.5"
                disabled={!playerState.currentTrack || playerState.duration === 0}
              />
            </div>
             {playerState.outroEndTime > 0 && playerState.duration > 0 && playerState.outroEndTime > playerState.duration && (
              <p className="text-xs text-destructive mt-1">Outro time cannot exceed track duration.</p>
            )}
          </div>
        )}

      </CardContent>
       <CardFooter className="justify-center pt-4 min-h-[36px]"> {/* Added min-height */}
         {!playerState.currentTrack && <p className="text-xs text-muted-foreground">Load an audio file.</p>}
         {isPlayerA && playerState.currentTrack && playerState.outroEndTime > 0 && (
           <p className="text-xs text-muted-foreground">Player B starts at {formatTime(playerState.outroEndTime)}.</p>
         )}
         {!isPlayerA && playerState.autoStartedByA && (
            <p className="text-xs text-accent">Auto-started by Player A.</p>
         )}
      </CardFooter>
    </Card>
  );

  return (
    <Card className="w-full max-w-4xl xl:max-w-5xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Dual Audio Player</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 md:space-y-0 md:flex md:flex-wrap md:justify-center md:gap-6">
        {renderPlayerUI("Player A", audioRefA, playerAState, handlersA, "a", true)}
        {renderPlayerUI("Player B", audioRefB, playerBState, handlersB, "b", false)}
      </CardContent>
      <CardFooter className="justify-center pt-6">
         <p className="text-sm text-muted-foreground">Load audio into both players. Set "Outro End Time" for Player A to enable auto-start for Player B.</p>
      </CardFooter>
    </Card>
  );
}

