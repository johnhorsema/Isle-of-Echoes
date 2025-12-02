import React, { Suspense } from 'react';
import { MeshTransmissionMaterial } from '@react-three/drei';
import { Player } from './Player';
import { TerrainManager } from './TerrainManager';
import { EnvironmentManager } from './EnvironmentManager';
import { CloudSystem } from './CloudSystem';
import { useGameStore } from '../store';

export const World: React.FC = () => {
  const seed = useGameStore((state) => state.seed);
  const isUnderwater = useGameStore((state) => state.isUnderwater);

  return (
    <>
      <EnvironmentManager />

      {!isUnderwater && <CloudSystem />}

      {/* Enhanced Water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]} receiveShadow>
        <planeGeometry args={[10000, 10000]} />
        <MeshTransmissionMaterial 
          resolution={512} 
          thickness={1.5} 
          anisotropy={1} 
          chromaticAberration={0.05}
          color="#44aaff"
          distortion={0.8}
          distortionScale={0.5}
          temporalDistortion={0.2}
          roughness={0.1}
          transmission={0.9}
        />
      </mesh>

      <Suspense fallback={null}>
        <TerrainManager seed={seed} />
      </Suspense>
      
      <Player />
    </>
  );
};