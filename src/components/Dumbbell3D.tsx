'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const BAR = '#c9ced9';
const GRIP = '#7d8391';
const PLATE = '#1b1b24';
const VOLT = '#3E8BFF';
const EMBER = '#FF7A29';

/**
 * Lightweight 3D dumbbell built entirely from primitives (~12 draw calls, no
 * model or HDR download). Performance guardrails:
 *  - device pixel ratio capped at 1.5
 *  - render loop fully paused when the canvas scrolls offscreen
 *  - reduced-motion users get a static, fully-lit pose
 */

function Dumbbell({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null);
  // Slow idle sway — Float (drei) handles the bobbing, this adds the turn.
  useFrame((state) => {
    if (!animate || !group.current) return;
    group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.4;
  });

  return (
    <group ref={group} rotation={[-0.12, 0, -0.45]}>
      {/* bar */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 2.4, 20]} />
        <meshStandardMaterial color={BAR} metalness={0.85} roughness={0.3} />
      </mesh>
      {/* knurled grip */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.058, 0.058, 0.8, 20]} />
        <meshStandardMaterial color={GRIP} metalness={0.5} roughness={0.6} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          {/* collar */}
          <mesh position={[side * 0.82, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.085, 0.085, 0.09, 20]} />
            <meshStandardMaterial color={side < 0 ? VOLT : EMBER} metalness={0.5} roughness={0.4} />
          </mesh>
          {/* three plates, largest outermost */}
          <mesh position={[side * 0.95, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.28, 0.28, 0.12, 32]} />
            <meshStandardMaterial color={PLATE} metalness={0.4} roughness={0.45} />
          </mesh>
          <mesh position={[side * 1.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.37, 0.37, 0.14, 32]} />
            <meshStandardMaterial color={PLATE} metalness={0.4} roughness={0.45} />
          </mesh>
          <mesh position={[side * 1.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.46, 0.46, 0.16, 32]} />
            <meshStandardMaterial color={PLATE} metalness={0.4} roughness={0.45} />
          </mesh>
          {/* accent ring on the outer plate */}
          <mesh position={[side * 1.31, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.46, 0.02, 12, 48]} />
            <meshStandardMaterial
              color={side < 0 ? VOLT : EMBER}
              metalness={0.4}
              roughness={0.5}
              emissive={side < 0 ? VOLT : EMBER}
              emissiveIntensity={0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Procedural environment map (three's RoomEnvironment) so the metallic bar
 * has real reflections without downloading an HDR file.
 */
function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    return () => {
      target.dispose();
      pmrem.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);
  return null;
}

export default function Dumbbell3D() {
  const reduce = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.05,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="h-full w-full" aria-hidden>
      <Canvas
        dpr={[1, 1.5]}
        frameloop={inView ? 'always' : 'never'}
        camera={{ position: [0, 0.3, 4.4], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[2.5, 4, 2]} intensity={1.8} color="#ffffff" />
        <directionalLight position={[-4, 0.5, 1]} intensity={1.4} color={VOLT} />
        <directionalLight position={[3, -2, 2.5]} intensity={0.9} color={EMBER} />
        <Suspense fallback={null}>
          <Env />
          {reduce ? (
            <Dumbbell animate={false} />
          ) : (
            <Float speed={1.3} rotationIntensity={0.15} floatIntensity={0.7}>
              <Dumbbell animate />
            </Float>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
