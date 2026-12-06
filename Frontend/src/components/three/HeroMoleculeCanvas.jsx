import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';
import { usePrefersReducedMotion } from '../../utils/webgl';

const HELIX_STEPS = 20;
const PARTICLE_COUNT = 72;

function createParticlePositions() {
  const arr = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    // Deterministic pseudo-random distribution so renders are pure
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const b = Math.sin(i * 78.233) * 43758.5453;
    const c = Math.sin(i * 45.164) * 43758.5453;
    const rx = a - Math.floor(a);
    const ry = b - Math.floor(b);
    const rz = c - Math.floor(c);
    arr[i * 3] = (rx - 0.5) * 14;
    arr[i * 3 + 1] = (ry - 0.5) * 8;
    arr[i * 3 + 2] = (rz - 0.5) * 6 - 1;
  }
  return arr;
}

const PARTICLE_POSITIONS = createParticlePositions();

function HelixAssembly({ isDark, reducedMotion }) {
  const groupRef = useRef(null);

  const rungs = useMemo(() => {
    const items = [];
    for (let i = 0; i < HELIX_STEPS; i++) {
      const t = (i / (HELIX_STEPS - 1)) * Math.PI * 3.2 - Math.PI * 1.6;
      const y = (i - (HELIX_STEPS - 1) / 2) * 0.34;
      const radius = 1.25;
      const x1 = Math.cos(t) * radius;
      const z1 = Math.sin(t) * radius;
      const x2 = -x1;
      const z2 = -z1;
      items.push({
        id: i,
        y,
        pos1: [x1, y, z1],
        pos2: [x2, y, z2],
        rotY: -t,
        length: radius * 2,
      });
    }
    return items;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current || reducedMotion) return;
    groupRef.current.rotation.y += delta * 0.18;
    groupRef.current.rotation.z = Math.sin(performance.now() * 0.0003) * 0.08 - 0.22;
  });

  const primaryColor = '#14B8A6';
  const secondaryColor = '#22D3EE';
  const rungColor = isDark ? '#5EEAD4' : '#0D9488';

  return (
    <Float speed={reducedMotion ? 0 : 1.2} rotationIntensity={reducedMotion ? 0 : 0.15} floatIntensity={reducedMotion ? 0 : 0.35}>
      <group ref={groupRef} position={[2.6, 0, -1.2]} rotation={[0.25, 0.4, -0.22]}>
        {rungs.map((r) => (
          <group key={r.id}>
            <mesh position={r.pos1}>
              <sphereGeometry args={[0.11, 14, 14]} />
              <meshStandardMaterial
                color={primaryColor}
                emissive={primaryColor}
                emissiveIntensity={isDark ? 0.55 : 0.2}
                roughness={0.25}
                metalness={0.35}
              />
            </mesh>
            <mesh position={r.pos2}>
              <sphereGeometry args={[0.11, 14, 14]} />
              <meshStandardMaterial
                color={secondaryColor}
                emissive={secondaryColor}
                emissiveIntensity={isDark ? 0.55 : 0.2}
                roughness={0.25}
                metalness={0.35}
              />
            </mesh>
            <mesh position={[0, r.y, 0]} rotation={[0, r.rotY, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, r.length, 8]} />
              <meshStandardMaterial
                color={rungColor}
                transparent
                opacity={isDark ? 0.42 : 0.32}
                roughness={0.4}
              />
            </mesh>
          </group>
        ))}
      </group>
    </Float>
  );
}

function AmbientParticles({ isDark, reducedMotion }) {
  const pointsRef = useRef(null);

  useFrame((_, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    pointsRef.current.rotation.y += delta * 0.025;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={PARTICLE_POSITIONS}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        color={isDark ? '#22D3EE' : '#0D9488'}
        transparent
        opacity={isDark ? 0.5 : 0.32}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function HeroMoleculeCanvas() {
  const { isDark } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      className="absolute inset-0 pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 7.2], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color(0x000000), 0);
        }}
      >
        <ambientLight intensity={isDark ? 0.65 : 0.9} />
        <directionalLight position={[5, 6, 4]} intensity={isDark ? 1.1 : 1.3} color="#5EEAD4" />
        <pointLight position={[-4, -3, 3]} intensity={isDark ? 0.9 : 0.5} color="#22D3EE" />
        <HelixAssembly isDark={isDark} reducedMotion={reducedMotion} />
        <AmbientParticles isDark={isDark} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
