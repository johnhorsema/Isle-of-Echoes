
import React, { useMemo, useEffect } from 'react';
import { useGameStore } from '../store';
import { getTerrainHeight, getMoisture, getBiome } from '../utils/noise';
import { Weather } from './Weather';
import { Sky, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { MusicService } from '../services/musicService';

export const EnvironmentManager: React.FC = () => {
  const seed = useGameStore((state) => state.seed);
  const playerPos = useGameStore((state) => state.playerPos);
  const isUnderwater = useGameStore((state) => state.isUnderwater);
  const forcedBiome = useGameStore((state) => state.forcedBiome);

  const { fogConfig, lighting, currentBiome } = useMemo(() => {
     let b = forcedBiome;
     
     // Calculate biome at player position if not forced
     if (!b) {
         const y = getTerrainHeight(playerPos[0], playerPos[2], seed);
         const m = getMoisture(playerPos[0], playerPos[2], seed);
         b = getBiome(y, m);
     }
     
     // Default configs (Grassland)
     let fColor = new THREE.Color('#aaccff');
     let fNear = 20;
     let fFar = 120;
     let ambInt = 0.6;
     let dirInt = 1.5;

     if (isUnderwater) {
         fColor = new THREE.Color('#001e30');
         fNear = 0;
         fFar = 20;
         ambInt = 0.2;
         dirInt = 0.3;
     } else {
         switch(b) {
             case 'desert':
                 fColor = new THREE.Color('#e6cc80');
                 fNear = 10;
                 fFar = 80;
                 break;
             case 'mesa':
                 fColor = new THREE.Color('#ffcc99');
                 fNear = 20;
                 fFar = 100;
                 ambInt = 0.7; // Bright
                 break;
             case 'savanna':
                 fColor = new THREE.Color('#ffeda0');
                 fNear = 15;
                 fFar = 90;
                 ambInt = 0.65;
                 break;
             case 'autumn':
                 fColor = new THREE.Color('#ffdca0');
                 fNear = 15;
                 fFar = 80;
                 ambInt = 0.55;
                 break;
             case 'swamp':
                 fColor = new THREE.Color('#1a331a');
                 fNear = 5;
                 fFar = 40;
                 ambInt = 0.3; // Darker
                 dirInt = 0.5;
                 break;
             case 'volcano':
                 fColor = new THREE.Color('#221111');
                 fNear = 5;
                 fFar = 50;
                 ambInt = 0.4; 
                 dirInt = 0.8;
                 break;
             case 'snow':
                 fColor = new THREE.Color('#eef2ff');
                 fNear = 10;
                 fFar = 80;
                 ambInt = 0.7; 
                 break;
             case 'jungle':
                 fColor = new THREE.Color('#88aa88');
                 fNear = 10;
                 fFar = 60;
                 break;
             case 'scorched':
                 fColor = new THREE.Color('#554444');
                 fNear = 10;
                 fFar = 70;
                 break;
         }
     }
     
     return { 
         fogConfig: { color: fColor, near: fNear, far: fFar }, 
         lighting: { ambient: ambInt, directional: dirInt }, 
         currentBiome: b 
     };
  }, [playerPos[0], playerPos[2], isUnderwater, forcedBiome, seed]);

  // Sync Music Theme
  useEffect(() => {
    MusicService.getInstance().setBiome(currentBiome, isUnderwater);
  }, [currentBiome, isUnderwater]);

  return (
    <>
      <color attach="background" args={[fogConfig.color]} />
      <fog attach="fog" args={[fogConfig.color, fogConfig.near, fogConfig.far]} />
      
      <ambientLight intensity={lighting.ambient} />
      <directionalLight 
        position={[100, 100, 50]} 
        intensity={lighting.directional} 
        castShadow 
        shadow-mapSize={[2048, 2048]}
      >
        <orthographicCamera attach="shadow-camera" args={[-100, 100, 100, -100, 1, 300]} />
      </directionalLight>
      
      {!isUnderwater && (
        <>
            <Sky sunPosition={[100, 100, 100]} turbidity={8} rayleigh={2} />
            <Stars radius={150} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            <Weather biome={currentBiome} />
        </>
      )}
    </>
  );
};
