import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';
import { usePrefersReducedMotion } from '../../utils/webgl';

const TOTAL_ARC_RAD = (240 * Math.PI) / 180;
const START_ROT_Z = (210 * Math.PI) / 180; // Matches 150° SVG gauge start in Three.js CCW coords

function readRiskPalette() {
  if (typeof window === 'undefined') {
    return { Low: '#14B8A6', Moderate: '#EAB308', High: '#F59E0B' };
  }
  const styles = getComputedStyle(document.documentElement);
  return {
    Low: styles.getPropertyValue('--color-risk-low').trim() || '#14B8A6',
    Moderate: styles.getPropertyValue('--color-risk-moderate').trim() || '#EAB308',
    High: styles.getPropertyValue('--color-risk-high').trim() || '#F59E0B',
  };
}

function RiskTorusMesh({ score, riskBand, isDark, animated, reducedMotion }) {
  const groupRef = useRef(null);
  const fillMeshRef = useRef(null);
  const currentScoreRef = useRef(animated && !reducedMotion ? 0 : score);

  const palette = useMemo(() => readRiskPalette(), []);
  const bandKey = riskBand === 'High' ? 'High' : riskBand === 'Moderate' ? 'Moderate' : 'Low';
  const accentHex = palette[bandKey];
  const glowIntensity = bandKey === 'High' ? 0.95 : bandKey === 'Moderate' ? 0.65 : 0.45;

  const trackGeometry = useMemo(
    () => new THREE.TorusGeometry(1.52, 0.16, 20, 72, TOTAL_ARC_RAD),
    []
  );

  // Recompute active arc geometry only when integer step changes significantly or on frame spring
  const activeGeometry = useMemo(() => {
    const ratio = Math.max(0.02, Math.min(1, score / 100));
    return new THREE.TorusGeometry(1.52, 0.185, 22, 64, TOTAL_ARC_RAD * ratio);
  }, [score]);

  useFrame((state, delta) => {
    const target = Math.max(0, Math.min(100, score));
    if (reducedMotion || !animated) {
      currentScoreRef.current = target;
    } else {
      currentScoreRef.current = THREE.MathUtils.damp(currentScoreRef.current, target, 4.5, delta);
    }

    if (fillMeshRef.current) {
      const ratio = Math.max(0.02, Math.min(1, currentScoreRef.current / 100));
      const scaleFactor = ratio / Math.max(0.02, Math.min(1, score / 100));
      // Smooth pulse on glow when animated and high/moderate risk
      const mat = fillMeshRef.current.material;
      if (mat) {
        const pulse = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2.4) * 0.12;
        mat.emissiveIntensity = Math.max(0.2, glowIntensity + pulse) * Math.min(1, scaleFactor + 0.25);
      }
    }

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.x = -0.34 + Math.sin(state.clock.elapsedTime * 0.9) * 0.04;
      groupRef.current.rotation.y = Math.cos(state.clock.elapsedTime * 0.7) * 0.08;
    }
  });

  const trackColor = isDark ? '#1E3A5F' : '#CBD5E1';

  return (
    <group ref={groupRef} rotation={[-0.34, 0, 0]} position={[0, -0.15, 0]}>
      {/* Background 240° track (drawn clockwise by mirroring X) */}
      <group scale={[-1, 1, 1]} rotation={[0, 0, Math.PI - START_ROT_Z]}>
        <mesh geometry={trackGeometry}>
          <meshStandardMaterial
            color={trackColor}
            roughness={0.5}
            metalness={0.15}
            transparent
            opacity={isDark ? 0.75 : 0.6}
          />
        </mesh>
        <mesh ref={fillMeshRef} geometry={activeGeometry}>
          <meshStandardMaterial
            color={accentHex}
            emissive={accentHex}
            emissiveIntensity={glowIntensity}
            roughness={0.22}
            metalness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function RiskScoreGauge3D({ score = 0, riskBand = 'Low', animated = true }) {
  const { isDark } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className="w-[280px] h-[218px] relative" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 4.35], fov: 42 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color(0x000000), 0);
        }}
      >
        <ambientLight intensity={isDark ? 0.7 : 1.0} />
        <directionalLight position={[3, 4, 5]} intensity={isDark ? 1.2 : 1.4} />
        <pointLight position={[-3, -2, 3]} intensity={0.6} color="#22D3EE" />
        <RiskTorusMesh
          score={score}
          riskBand={riskBand}
          isDark={isDark}
          animated={animated}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
