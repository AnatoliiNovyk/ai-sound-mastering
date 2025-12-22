
import type { Preset, StreamingPlatform } from './types';

export const masteringPresets: Preset[] = [
  { id: 'edm', name: 'EDM' },
  { id: 'hip-hop', name: 'Hip-Hop' },
  { id: 'pop', name: 'Pop' },
  { id: 'rock', name: 'Rock' },
  { id: 'classical', name: 'Classical' },
  { id: 'jazz', name: 'Jazz' },
  { id: 'drum-and-bass', name: 'Drum & Bass' },
  { id: 'neurofunk', name: 'Neurofunk' },
];

export const streamingPlatforms: StreamingPlatform[] = [
  { id: 'spotify', name: 'Spotify', lufs: -14 },
  { id: 'apple-music', name: 'Apple Music', lufs: -16 },
  { id: 'youtube', name: 'YouTube', lufs: -14 },
  { id: 'tidal', name: 'Tidal', lufs: -14 },
  { id: 'soundcloud', name: 'SoundCloud', lufs: -9 },
];
