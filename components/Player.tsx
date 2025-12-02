import React, { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../store';
import { getTerrainHeight } from '../utils/noise';

const WALK_SPEED = 10;
const SPRINT_SPEED = 18;
const SWIM_SPEED = 8;
const SWIM_SPRINT_SPEED = 14;

const JUMP_FORCE = 12;
const GRAVITY = 30;
const WATER_LEVEL = -1.5;
const PLAYER_HEIGHT = 1.8;

// Drag (Damping) coefficients
const DRAG_GROUND = 10.0;
const DRAG_AIR = 0.8;
const DRAG_WATER = 2.5;

export const Player: React.FC = () => {
  const { camera } = useThree();
  
  const seed = useGameStore((state) => state.seed);
  const isPaused = useGameStore((state) => state.isPaused);
  const setPaused = useGameStore((state) => state.setPaused);
  const setPosition = useGameStore((state) => state.setPosition);
  const setUnderwater = useGameStore((state) => state.setUnderwater);
  const initialPlayerPos = useGameStore((state) => state.playerPos);
  
  // Input State
  const moveState = useRef({
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
      crouch: false
  });
  
  const velocity = useRef(new THREE.Vector3());
  const canJump = useRef(false);
  const lastStoreUpdate = useRef(0);

  // Initialize Position
  useEffect(() => {
    camera.position.set(...initialPlayerPos);
  }, []);

  // Controls
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW': moveState.current.forward = true; break;
        case 'ArrowLeft':
        case 'KeyA': moveState.current.left = true; break;
        case 'ArrowDown':
        case 'KeyS': moveState.current.backward = true; break;
        case 'ArrowRight':
        case 'KeyD': moveState.current.right = true; break;
        case 'Space': moveState.current.jump = true; break;
        case 'ShiftLeft':
        case 'ShiftRight': moveState.current.sprint = true; break;
        case 'KeyC':
        case 'ControlLeft':
        case 'ControlRight': moveState.current.crouch = true; break;
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW': moveState.current.forward = false; break;
        case 'ArrowLeft':
        case 'KeyA': moveState.current.left = false; break;
        case 'ArrowDown':
        case 'KeyS': moveState.current.backward = false; break;
        case 'ArrowRight':
        case 'KeyD': moveState.current.right = false; break;
        case 'Space': moveState.current.jump = false; break;
        case 'ShiftLeft':
        case 'ShiftRight': moveState.current.sprint = false; break;
        case 'KeyC':
        case 'ControlLeft':
        case 'ControlRight': moveState.current.crouch = false; break;
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Physics Loop
  useFrame((state, delta) => {
    if (isPaused) return;

    // Cap delta to prevent physics explosion on lag spikes
    const dt = Math.min(delta, 0.1);

    const isSubmerged = camera.position.y < WATER_LEVEL;
    const inputs = moveState.current;
    
    // --- Determine Target Physics Properties ---
    let targetSpeed = 0;
    let damping = 0;
    let accel = 0;

    if (isSubmerged) {
        targetSpeed = inputs.sprint ? SWIM_SPRINT_SPEED : SWIM_SPEED;
        damping = DRAG_WATER;
        accel = targetSpeed * damping;
    } else {
        targetSpeed = inputs.sprint ? SPRINT_SPEED : WALK_SPEED;
        if (canJump.current) {
             damping = DRAG_GROUND;
             accel = targetSpeed * damping; 
        } else {
             damping = DRAG_AIR;
             accel = targetSpeed * 2.0; // Less air control
        }
    }
    
    // --- Input Vectors ---
    const moveDir = new THREE.Vector3();
    const forward = (inputs.forward ? 1 : 0) - (inputs.backward ? 1 : 0);
    const right = (inputs.right ? 1 : 0) - (inputs.left ? 1 : 0);
    
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);

    if (isSubmerged) {
        // Water: Free 3D movement aligned with camera
        const sideVec = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
        
        moveDir.addScaledVector(camDir, forward);
        moveDir.addScaledVector(sideVec, right);
        
        // Vertical strafe overrides
        if (inputs.jump) moveDir.y += 0.5;
        if (inputs.crouch) moveDir.y -= 0.5;
    } else {
        // Land: Planar movement
        camDir.y = 0;
        camDir.normalize();
        const sideVec = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();

        moveDir.addScaledVector(camDir, forward);
        moveDir.addScaledVector(sideVec, right);
    }

    if (moveDir.lengthSq() > 0) moveDir.normalize();

    // --- Apply Acceleration ---
    velocity.current.x += moveDir.x * accel * dt;
    velocity.current.z += moveDir.z * accel * dt;
    if (isSubmerged) {
        velocity.current.y += moveDir.y * accel * dt;
    } else {
        // Gravity on land
        velocity.current.y -= GRAVITY * dt;
        
        // Jump
        if (inputs.jump && canJump.current) {
            velocity.current.y = JUMP_FORCE;
            canJump.current = false;
        }
    }

    // --- Apply Damping (Exponential Decay) ---
    const dampingFactor = Math.exp(-damping * dt);
    velocity.current.x *= dampingFactor;
    velocity.current.z *= dampingFactor;
    if (isSubmerged) {
        velocity.current.y *= dampingFactor;
    }

    // --- Integration ---
    camera.position.addScaledVector(velocity.current, dt);

    // --- Collision ---
    const terrainH = getTerrainHeight(camera.position.x, camera.position.z, seed);
    
    if (camera.position.y < terrainH + PLAYER_HEIGHT) {
        camera.position.y = terrainH + PLAYER_HEIGHT;
        velocity.current.y = Math.max(0, velocity.current.y);
        canJump.current = true;
    } else {
        canJump.current = false;
    }

    // --- Store Sync (Throttled) ---
    if (state.clock.elapsedTime - lastStoreUpdate.current > 0.2) {
      setPosition([camera.position.x, camera.position.y, camera.position.z]);
      setUnderwater(isSubmerged);
      lastStoreUpdate.current = state.clock.elapsedTime;
    }
  });

  return (
    <PointerLockControls 
      onUnlock={() => setPaused(true)} 
      onLock={() => setPaused(false)}
    />
  );
};
