export interface Track {
  id: string;
  title: string;
  artist: string;
  duration: number; // in seconds
  filePath?: string; // URL or path to the audio file
  coverArt?: string; // URL to cover art image
  dataUrl?: string; // For locally loaded files
}

export interface Playlist {
  id:string;
  name: string;
  tracks: Track[];
  description?: string;
}

export interface Marker {
  id: string;
  time: number; // in seconds
  label: string;
  type: 'segue' | 'fade-in' | 'fade-out' | 'intro-start' | 'intro-end' | 'outro-start' | 'outro-end';
}

export interface AudioFile {
  name: string;
  type: string;
  size: number;
  dataUrl: string; // base64 encoded data URI
  duration?: number;
}
