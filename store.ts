import { create } from 'zustand';
import { BiomeType } from './utils/noise';

interface GameState {
  seed: string;
  isPaused: boolean;
  playerPos: [number, number, number]; // x, y, z
  isUnderwater: boolean;
  forcedBiome: BiomeType | null;
  setSeed: (seed: string) => void;
  setPaused: (paused: boolean) => void;
  setPosition: (pos: [number, number, number]) => void;
  setUnderwater: (isUnderwater: boolean) => void;
  setForcedBiome: (biome: BiomeType | null) => void;
}

export const useGameStore = create<GameState>((set) => ({
  seed: Math.random().toString(36).substring(7),
  isPaused: true,
  playerPos: [0, 20, 0],
  isUnderwater: false,
  forcedBiome: null, // Default to procedural (null), 'grassland' would be forest
  setSeed: (seed) => set({ seed }),
  setPaused: (isPaused) => set({ isPaused }),
  setPosition: (playerPos) => set({ playerPos }),
  setUnderwater: (isUnderwater) => set({ isUnderwater }),
  setForcedBiome: (forcedBiome) => set({ forcedBiome }),
}));