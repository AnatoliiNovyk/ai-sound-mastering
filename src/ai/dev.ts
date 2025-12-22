import { config } from 'dotenv';
config();

import '@/ai/flows/analyze-track-for-genre.ts';
import '@/ai/flows/master-track-with-presets.ts';
import '@/ai/flows/generate-dolby-atmos-master.ts';