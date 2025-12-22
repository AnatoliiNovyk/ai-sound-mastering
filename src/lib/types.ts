export type Track = {
  id: string;
  title: string;
  artist: string;
  duration: number; // in seconds
  coverArt?: string;
  genre?: string;
  lufs?: number;
  dynamicRange?: number;
  stereoWidth?: number;
};

export type Project = {
  id: string;
  name: string;
  tracks: Track[];
  createdAt: string;
  status: 'In Progress' | 'Mastered' | 'Archived';
};

export type Preset = {
  id: string;
  name: string;
};

export type StreamingPlatform = {
  id: string;
  name: string;
  lufs: number;
};
