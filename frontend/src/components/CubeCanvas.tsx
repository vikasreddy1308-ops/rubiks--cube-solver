import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CubeState } from '../utils/cube-state';

interface CubeCanvasProps {
  cubeState: CubeState;
  animatingMove: string | null;
  onAnimationComplete: () => void;
  playbackSpeed: number;
}

// Map color codes to hex values
const COLOR_MAP: Record<string, number> = {
  W: 0xffffff, // White
  Y: 0xfacc15, // Yellow
  O: 0xf97316, // Orange
  R: 0xef4444, // Red
  G: 0x22c55e, // Green
  B: 0x3b82f6, // Blue
  black: 0x18181b // Core black
};

export default function CubeCanvas({
  cubeState,
  animatingMove,
  onAnimationComplete,
  playbackSpeed
}: CubeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Keep mutable references to Three.js objects to avoid React state re-render lags
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cubiesRef = useRef<THREE.Group[]>([]);
  const pivotRef = useRef<THREE.Group | null>(null);
  const isAnimatingRef = useRef<boolean>(false);

  // Initialize Three.js Scene
  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Setup Scene, Camera & Renderer
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(6, 6, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    // 2. Setup Orbit Controls (Orbit and zoom interaction)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 4;
    controls.maxDistance = 15;

    // 3. Add Ambient & Directional Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(5, 10, 7);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    dirLight2.position.set(-5, -5, -5);
    scene.add(dirLight2);

    // 4. Create Animation Pivot Group
    const pivot = new THREE.Group();
    scene.add(pivot);
    pivotRef.current = pivot;

    // 5. Construct the 3D Rubik's Cube (27 cubies)
    const cubies: THREE.Group[] = [];
    const cubieSize = 0.95;
    const stickerOffset = 0.485;
    const stickerSize = 0.82;

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          // Center core is hidden, but creating it maintains structural loops
          const cubieGroup = new THREE.Group();
          cubieGroup.position.set(x, y, z);
          // Set custom user data to query positions later
          cubieGroup.userData = { initialX: x, initialY: y, initialZ: z };

          // A. Create Black Cubie Core Mesh
          const coreGeo = new THREE.BoxGeometry(cubieSize, cubieSize, cubieSize);
          const coreMat = new THREE.MeshStandardMaterial({ 
            color: COLOR_MAP.black,
            roughness: 0.5,
            metalness: 0.1
          });
          const coreMesh = new THREE.Mesh(coreGeo, coreMat);
          cubieGroup.add(coreMesh);

          // B. Add colored sticker planes on outer faces
          const stickerMatParams = (colorCode: string) => new THREE.MeshStandardMaterial({
            color: COLOR_MAP[colorCode] || COLOR_MAP.black,
            roughness: 0.2,
            metalness: 0.1
          });

          const stickerGeo = new THREE.BoxGeometry(
            stickerSize, 
            0.02, 
            stickerSize
          );

          // Top face (+Y)
          if (y === 1) {
            const sticker = new THREE.Mesh(stickerGeo, stickerMatParams('W'));
            sticker.position.y = stickerOffset;
            sticker.name = 'U';
            cubieGroup.add(sticker);
          }
          // Bottom face (-Y)
          if (y === -1) {
            const sticker = new THREE.Mesh(stickerGeo, stickerMatParams('Y'));
            sticker.position.y = -stickerOffset;
            sticker.rotation.x = Math.PI;
            sticker.name = 'D';
            cubieGroup.add(sticker);
          }
          // Right face (+X)
          if (x === 1) {
            const sticker = new THREE.Mesh(stickerGeo, stickerMatParams('R'));
            sticker.position.x = stickerOffset;
            sticker.rotation.z = -Math.PI / 2;
            sticker.name = 'R';
            cubieGroup.add(sticker);
          }
          // Left face (-X)
          if (x === -1) {
            const sticker = new THREE.Mesh(stickerGeo, stickerMatParams('O'));
            sticker.position.x = -stickerOffset;
            sticker.rotation.z = Math.PI / 2;
            sticker.name = 'L';
            cubieGroup.add(sticker);
          }
          // Front face (+Z)
          if (z === 1) {
            const sticker = new THREE.Mesh(stickerGeo, stickerMatParams('G'));
            sticker.position.z = stickerOffset;
            sticker.rotation.x = Math.PI / 2;
            sticker.name = 'F';
            cubieGroup.add(sticker);
          }
          // Back face (-Z)
          if (z === -1) {
            const sticker = new THREE.Mesh(stickerGeo, stickerMatParams('B'));
            sticker.position.z = -stickerOffset;
            sticker.rotation.x = -Math.PI / 2;
            sticker.name = 'B';
            cubieGroup.add(sticker);
          }

          scene.add(cubieGroup);
          cubies.push(cubieGroup);
        }
      }
    }
    cubiesRef.current = cubies;

    // 6. Animation Render Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 7. Handle Resize Events
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      // Dispose materials & geometries to prevent memory leaks
      renderer.dispose();
      cubies.forEach(g => {
        g.traverse(obj => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach(m => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
      });
    };
  }, []);

  // Update stickers' colors to match the current CubeState (syncing model to view)
  const syncColors = (state: CubeState) => {
    const cubies = cubiesRef.current;
    if (cubies.length === 0) return;

    const stickerWorldPos = new THREE.Vector3();
    const cubieWorldPos = new THREE.Vector3();

    cubies.forEach(cubie => {
      // Find current rounded position in world coordinate space
      const x = Math.round(cubie.position.x);
      const y = Math.round(cubie.position.y);
      const z = Math.round(cubie.position.z);

      cubie.children.forEach(child => {
        // Only update meshes representing face stickers
        if (!(child instanceof THREE.Mesh) || child.name === '') return;

        // Determine which direction the sticker is facing in world space
        child.getWorldPosition(stickerWorldPos);
        cubie.getWorldPosition(cubieWorldPos);
        const dir = new THREE.Vector3().subVectors(stickerWorldPos, cubieWorldPos);

        let colorCode = 'black';

        // Check the dominant axis of the offset direction
        if (dir.y > 0.25) {
          // Facing UP (+Y)
          const idx = (z + 1) * 3 + (x + 1);
          colorCode = state.U[idx];
        } else if (dir.y < -0.25) {
          // Facing DOWN (-Y)
          const idx = (-z + 1) * 3 + (x + 1);
          colorCode = state.D[idx];
        } else if (dir.x > 0.25) {
          // Facing RIGHT (+X)
          const idx = (-y + 1) * 3 + (-z + 1);
          colorCode = state.R[idx];
        } else if (dir.x < -0.25) {
          // Facing LEFT (-X)
          const idx = (-y + 1) * 3 + (z + 1);
          colorCode = state.L[idx];
        } else if (dir.z > 0.25) {
          // Facing FRONT (+Z)
          const idx = (-y + 1) * 3 + (x + 1);
          colorCode = state.F[idx];
        } else if (dir.z < -0.25) {
          // Facing BACK (-Z)
          const idx = (-y + 1) * 3 + (-x + 1);
          colorCode = state.B[idx];
        }

        const material = child.material as THREE.MeshStandardMaterial;
        material.color.setHex(COLOR_MAP[colorCode] || COLOR_MAP.black);
      });
    });
  };

  // Sync colors whenever cubeState changes externally (and no rotation animation is active)
  useEffect(() => {
    if (!isAnimatingRef.current) {
      syncColors(cubeState);
    }
  }, [cubeState]);

  // Handle Playback Solution Turn Animations
  useEffect(() => {
    if (!animatingMove || isAnimatingRef.current) return;

    const scene = sceneRef.current;
    const pivot = pivotRef.current;
    const cubies = cubiesRef.current;

    if (!scene || !pivot || cubies.length === 0) return;

    isAnimatingRef.current = true;

    // A. Parse move notation
    const face = animatingMove[0];
    const isPrime = animatingMove.endsWith("'");
    const isDouble = animatingMove.endsWith('2');

    // Determine target rotation angle
    let targetAngle = -Math.PI / 2; // Default clockwise
    if (isPrime) targetAngle = Math.PI / 2;
    if (isDouble) targetAngle = -Math.PI;

    // Standard coordinate adjustments for D, L, B faces
    if (face === 'D' || face === 'L' || face === 'B') {
      targetAngle = -targetAngle;
    }

    // B. Select cubies corresponding to the active face
    const activeCubies: THREE.Group[] = [];
    const checkCoords = (val: number, target: number) => Math.abs(val - target) < 0.2;

    cubies.forEach(cubie => {
      const pos = cubie.position;
      let matches = false;

      if (face === 'U' && checkCoords(pos.y, 1)) matches = true;
      else if (face === 'D' && checkCoords(pos.y, -1)) matches = true;
      else if (face === 'R' && checkCoords(pos.x, 1)) matches = true;
      else if (face === 'L' && checkCoords(pos.x, -1)) matches = true;
      else if (face === 'F' && checkCoords(pos.z, 1)) matches = true;
      else if (face === 'B' && checkCoords(pos.z, -1)) matches = true;

      if (matches) {
        activeCubies.push(cubie);
      }
    });

    // C. Attach active cubies to rotation pivot
    pivot.rotation.set(0, 0, 0);
    activeCubies.forEach(cubie => pivot.attach(cubie));

    // D. Animate rotation over time
    const duration = playbackSpeed; // Map speed delay directly to transition
    const startTime = performance.now();
    const axis = new THREE.Vector3(
      face === 'R' || face === 'L' ? 1 : 0,
      face === 'U' || face === 'D' ? 1 : 0,
      face === 'F' || face === 'B' ? 1 : 0
    );

    let animationFrameId: number;

    const animateRotation = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing curve (ease-out-cubic)
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const angle = targetAngle * easeProgress;

      if (axis.x === 1) pivot.rotation.x = angle;
      if (axis.y === 1) pivot.rotation.y = angle;
      if (axis.z === 1) pivot.rotation.z = angle;

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animateRotation);
      } else {
        // E. Finish rotation: Snap pivot rotation
        if (axis.x === 1) pivot.rotation.x = targetAngle;
        if (axis.y === 1) pivot.rotation.y = targetAngle;
        if (axis.z === 1) pivot.rotation.z = targetAngle;

        // F. Return cubies back to scene (maintains local coordinates transforms)
        activeCubies.forEach(cubie => scene.attach(cubie));
        
        // G. Clean up pivot rotation
        pivot.rotation.set(0, 0, 0);

        // H. Sync final sticker colors to rounded coordinate positions
        syncColors(cubeState);

        isAnimatingRef.current = false;
        onAnimationComplete();
      }
    };

    animationFrameId = requestAnimationFrame(animateRotation);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [animatingMove]);

  return (
    <div className="viewport-container">
      <div ref={containerRef} className="canvas-container" />
    </div>
  );
}
