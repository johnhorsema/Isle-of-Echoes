import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cloud } from '@react-three/drei';
import * as THREE from 'three';

export const CloudSystem: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const cloud1 = useRef<THREE.Group>(null);
  const cloud2 = useRef<THREE.Group>(null);
  const cloud3 = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      // General drift
      groupRef.current.position.x += delta * 0.8;
      
      // Reset position to create infinite scrolling feel (simple wrap)
      if (groupRef.current.position.x > 100) {
        groupRef.current.position.x = -100;
      }

      // Internal turbulence/movement
      const t = state.clock.elapsedTime;
      if (cloud1.current) cloud1.current.rotation.y = Math.sin(t * 0.05) * 0.1;
      if (cloud2.current) cloud2.current.rotation.y = Math.cos(t * 0.06) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* High altitude wispy clouds */}
      <group ref={cloud1}>
        <Cloud position={[-50, 60, -50]} seed={1} opacity={0.4} bounds={[40, 5, 40]} segments={30} volume={15} speed={0.1} />
      </group>

      {/* Mid altitude fluffy clouds */}
      <group ref={cloud2}>
        <Cloud position={[40, 45, 20]} seed={2} opacity={0.6} bounds={[20, 10, 20]} segments={20} volume={10} speed={0.2} color="#eeeeff" />
        <Cloud position={[-20, 50, 60]} seed={3} opacity={0.5} bounds={[30, 8, 30]} segments={25} volume={12} speed={0.15} />
      </group>

      {/* Low drifting distinct clouds */}
      <group ref={cloud3}>
        <Cloud position={[0, 35, -20]} seed={4} opacity={0.7} bounds={[15, 6, 15]} segments={15} volume={8} speed={0.3} color="#ffffff" />
      </group>
    </group>
  );
};