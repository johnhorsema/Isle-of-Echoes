import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import { World } from './components/World';
import { UI } from './components/UI';
import { useGameStore } from './store';
import { MusicService } from './services/musicService';

export default function App() {
  const isPaused = useGameStore((state) => state.isPaused);
  const setPaused = useGameStore((state) => state.setPaused);
  const setSeed = useGameStore((state) => state.setSeed);
  const setPosition = useGameStore((state) => state.setPosition);
  
  const [started, setStarted] = useState(false);

  useEffect(() => {
    // Parse URL params
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get('seed');
    const lat = parseFloat(params.get('lat') || '0');
    const long = parseFloat(params.get('long') || '0');

    if (seedParam) {
      setSeed(seedParam);
    }
    
    // Set initial position if coords provided (Lat -> Z, Long -> X)
    if (params.has('lat') || params.has('long')) {
      // Small delay to ensure world is ready or just set store immediately
      setPosition([long, 20, lat]); 
    }

    // Init Music Service (lazy load)
    const music = MusicService.getInstance();
    return () => music.stop();
  }, []);

  const handleStart = () => {
    setStarted(true);
    setPaused(false);
    MusicService.getInstance().start();
    
    // Attempt to lock pointer immediately on user interaction
    const canvas = document.querySelector('canvas');
    if (canvas) {
        // Handle potential promise rejection to prevent "Unable to use Pointer Lock API" error
        // in cases where the lock is interrupted or fails.
        const promise = (canvas as any).requestPointerLock();
        if (promise && typeof promise.catch === 'function') {
            promise.catch((e: any) => console.warn("Pointer lock failed:", e));
        }
    }
  };

  return (
    <div className="relative w-full h-full select-none font-mono text-white">
      {/* 3D Scene */}
      <Canvas shadows camera={{ fov: 60, near: 0.1, far: 1000 }}>
        {started && <World />}
      </Canvas>
      <Loader />

      {/* UI Overlay */}
      {started && <UI />}

      {/* Start Screen */}
      {!started && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-50">
          <h1 className="text-6xl font-bold mb-4 tracking-tighter text-emerald-400 drop-shadow-lg">ISLE OF ECHOES</h1>
          <p className="mb-8 text-gray-300">Procedural Exploration & Ambient Soundscapes</p>
          <button 
            onClick={handleStart}
            className="px-8 py-3 bg-white text-black font-bold text-xl hover:scale-105 transition-transform rounded-sm"
          >
            ENTER WORLD
          </button>
        </div>
      )}
    </div>
  );
}