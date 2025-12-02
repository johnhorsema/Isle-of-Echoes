import React, { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TerrainChunk } from './TerrainChunk';
import { useGameStore } from '../store';
import * as THREE from 'three';

const CHUNK_SIZE = 60; // Size of each chunk in world units
const RENDER_DISTANCE = 3; // Radius of chunks to render (3 = 7x7 grid)

export const TerrainManager: React.FC<{ seed: string }> = ({ seed }) => {
  // Only subscribe to forcedBiome. We do NOT want to re-render when playerPos changes.
  const forcedBiome = useGameStore((state) => state.forcedBiome);
  
  const [chunks, setChunks] = useState<{ key: string; x: number; z: number }[]>([]);
  const prevChunkRef = useRef<{x: number, z: number} | null>(null);

  useFrame(() => {
    // Access playerPos directly from store state without subscription
    const { playerPos } = useGameStore.getState();

    // Current chunk coordinates
    const cx = Math.floor(playerPos[0] / CHUNK_SIZE);
    const cz = Math.floor(playerPos[2] / CHUNK_SIZE);

    if (!prevChunkRef.current || prevChunkRef.current.x !== cx || prevChunkRef.current.z !== cz) {
      prevChunkRef.current = { x: cx, z: cz };
      updateChunks(cx, cz);
    }
  });

  const updateChunks = (cx: number, cz: number) => {
    const newChunks = [];
    for (let x = cx - RENDER_DISTANCE; x <= cx + RENDER_DISTANCE; x++) {
      for (let z = cz - RENDER_DISTANCE; z <= cz + RENDER_DISTANCE; z++) {
        newChunks.push({ key: `${x},${z}`, x, z });
      }
    }
    setChunks(newChunks);
  };

  return (
    <group>
      {chunks.map((chunk) => (
        <TerrainChunk 
          key={chunk.key} 
          position={[chunk.x * CHUNK_SIZE, 0, chunk.z * CHUNK_SIZE]} 
          size={CHUNK_SIZE} 
          seed={seed}
          chunkX={chunk.x}
          chunkZ={chunk.z}
          forcedBiome={forcedBiome}
        />
      ))}
    </group>
  );
};