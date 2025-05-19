import type { Track, Playlist } from '@/lib/types';
import { mockTrackCatalog } from '@/data/mockTracks';

// Simplified rule for now
interface PlaylistGenerationRules {
  numberOfTracks: number;
  // In a real system, this would include genre, mood, artist rotation, etc.
}

export function generatePlaylist(rules: PlaylistGenerationRules): Playlist {
  const { numberOfTracks } = rules;
  
  // Shuffle the mock catalog and take the required number of tracks
  const shuffledTracks = [...mockTrackCatalog].sort(() => 0.5 - Math.random());
  const selectedTracks = shuffledTracks.slice(0, Math.min(numberOfTracks, mockTrackCatalog.length));

  return {
    id: `playlist-${Date.now()}`,
    name: `Generated Playlist (${numberOfTracks} tracks)`,
    tracks: selectedTracks,
    description: `An automatically generated playlist with ${numberOfTracks} tracks.`,
  };
}
