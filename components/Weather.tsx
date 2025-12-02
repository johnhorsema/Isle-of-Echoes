
import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BiomeType } from '../utils/noise';

interface WeatherProps {
    biome: BiomeType | null;
}

export const Weather: React.FC<WeatherProps> = ({ biome }) => {
    const { camera } = useThree();
    const particlesRef = useRef<THREE.Points>(null);
    
    // Config based on biome
    const config = useMemo(() => {
        switch(biome) {
            case 'snow':
                return { count: 3000, color: '#ffffff', speedY: -3, speedX: 1, size: 0.2, turbulence: 0.5 };
            case 'desert':
            case 'mesa':
            case 'savanna':
                return { count: 2000, color: '#e6cc80', speedY: -0.5, speedX: 15, size: 0.15, turbulence: 0.2 };
            case 'volcano':
            case 'scorched':
                // Smoke/Ash Effect
                return { count: 1200, color: '#444444', speedY: 3, speedX: 1, size: 0.8, turbulence: 2.0 };
            case 'jungle':
                // Light Mist/Spores
                return { count: 1000, color: '#ccffcc', speedY: -0.2, speedX: 0.2, size: 0.1, turbulence: 1.0 };
            case 'swamp':
                // Fireflies
                return { count: 500, color: '#aaff00', speedY: 0.5, speedX: 0.2, size: 0.3, turbulence: 1.5, emissive: true };
            case 'autumn':
                // Falling Leaves
                return { count: 1500, color: '#d2691e', speedY: -2.0, speedX: 2.0, size: 0.25, turbulence: 3.0 };
            default:
                return null;
        }
    }, [biome]);

    const { positions, velocities, randomOffsets } = useMemo(() => {
        if (!config) return { positions: new Float32Array(0), velocities: new Float32Array(0), randomOffsets: new Float32Array(0) };
        
        const pos = new Float32Array(config.count * 3);
        const vel = new Float32Array(config.count * 3);
        const rand = new Float32Array(config.count); // For individual turbulence offsets
        
        for (let i = 0; i < config.count; i++) {
            // Spawn around 0,0,0
            pos[i*3] = (Math.random() - 0.5) * 80;
            pos[i*3+1] = (Math.random() - 0.5) * 40;
            pos[i*3+2] = (Math.random() - 0.5) * 80;
            
            vel[i*3] = (Math.random() - 0.5) * 0.5 + config.speedX;
            vel[i*3+1] = (Math.random() - 0.5) * 0.5 + config.speedY;
            vel[i*3+2] = (Math.random() - 0.5) * 0.5;

            rand[i] = Math.random() * Math.PI * 2;
        }
        return { positions: pos, velocities: vel, randomOffsets: rand };
    }, [config]);

    useFrame((state, delta) => {
        if (!particlesRef.current || !config) return;
        
        const positionsAttr = particlesRef.current.geometry.attributes.position;
        const positionsArr = positionsAttr.array as Float32Array;
        
        const camX = camera.position.x;
        const camY = camera.position.y;
        const camZ = camera.position.z;
        const time = state.clock.elapsedTime;

        for (let i = 0; i < config.count; i++) {
            let vx = velocities[i*3];
            let vy = velocities[i*3+1];
            let vz = velocities[i*3+2];

            // Apply Turbulence
            if (config.turbulence > 0) {
                vx += Math.sin(time + randomOffsets[i]) * config.turbulence * delta;
                vz += Math.cos(time + randomOffsets[i] * 0.5) * config.turbulence * delta;
            }

            positionsArr[i*3] += vx * delta;
            positionsArr[i*3+1] += vy * delta;
            positionsArr[i*3+2] += vz * delta;
            
            // Wrap around logic relative to camera
            const range = 40;
            const yRange = 25;

            // X
            if (positionsArr[i*3] > camX + range) positionsArr[i*3] -= range * 2;
            else if (positionsArr[i*3] < camX - range) positionsArr[i*3] += range * 2;
            
            // Y
            if (positionsArr[i*3+1] > camY + yRange) positionsArr[i*3+1] -= yRange * 2;
            else if (positionsArr[i*3+1] < camY - yRange) positionsArr[i*3+1] += yRange * 2;
            
            // Z
            if (positionsArr[i*3+2] > camZ + range) positionsArr[i*3+2] -= range * 2;
            else if (positionsArr[i*3+2] < camZ - range) positionsArr[i*3+2] += range * 2;
        }
        positionsAttr.needsUpdate = true;
    });

    if (!config) return null;

    return (
        <points ref={particlesRef} key={biome || 'none'}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={config.count}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial 
                color={config.color} 
                size={config.size} 
                transparent 
                opacity={0.6} 
                sizeAttenuation 
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    );
};
