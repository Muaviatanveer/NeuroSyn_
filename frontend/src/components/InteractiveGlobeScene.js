import React, { useMemo, useRef } from 'react';
import { useFrame, useThree, extend } from '@react-three/fiber';
import { Sphere, Stars, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '@mui/material';
import { shaderMaterial } from '@react-three/drei';

// 1. Define the custom shader material for the Fresnel glow
const GlowMaterial = shaderMaterial(
  // Uniforms
  {
    glowColor: new THREE.Color('#00aaff'),
    power: 2.5, // How tight the glow is
    intensity: 1.5, // How bright the glow is
  },
  // Vertex Shader
  `
    varying vec3 vNormal;
    varying vec3 vPosition;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vPosition = vec3(modelViewMatrix * vec4(position, 1.0));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  // Fragment Shader
  `
    uniform vec3 glowColor;
    uniform float power;
    uniform float intensity;
    varying vec3 vNormal;
    varying vec3 vPosition;
    void main() {
      float viewAngle = dot(normalize(vPosition), vNormal);
      float fresnel = pow(1.0 + viewAngle, power);
      gl_FragColor = vec4(glowColor, fresnel * intensity);
    }
  `
);

extend({ GlowMaterial });


function DataArcs({ isDarkMode }) {
  const theme = useTheme();
  const lines = useMemo(() => {
    return Array.from({ length: 70 }).map(() => { // Increased arc count
      const start = new THREE.Vector3().setFromSpherical(new THREE.Spherical(1, Math.acos(1 - 2 * Math.random()), Math.random() * 2 * Math.PI));
      const end = new THREE.Vector3().setFromSpherical(new THREE.Spherical(1, Math.acos(1 - 2 * Math.random()), Math.random() * 2 * Math.PI));
      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5).normalize().multiplyScalar(1.1 + Math.random() * 0.2);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      return {
        curve,
        ref: React.createRef(),
        speed: Math.random() * 0.4 + 0.2, // Increased speed range
        color: isDarkMode ? theme.palette.primary.main : '#0055aa',
      };
    });
  }, [isDarkMode, theme.palette.primary.main]);

  useFrame((state) => {
    lines.forEach((line) => {
      if (line.ref.current && line.ref.current.material) {
        const pulse = (Math.sin(state.clock.elapsedTime * line.speed) + 1) / 2;
        line.ref.current.material.opacity = 0.3 + pulse * 0.4; // More visible pulse
      }
    });
  });

  return lines.map((line, i) => (
    <Line
      key={i}
      ref={line.ref}
      points={line.curve.getPoints(20)}
      color={line.color}
      transparent
      depthWrite={false}
      lineWidth={1.0} // Slightly thicker
    />
  ));
}

export default function InteractiveGlobeScene({ isDarkMode }) {
  const globeRef = useRef(null);
  const starsRef = useRef(null);
  const controlsRef = useRef(null);
  const { size } = useThree();
  const theme = useTheme();

  const scale = size.width < 600 ? 0.8 : 1;

  useFrame((state, delta) => {
    if (globeRef.current) {
      // === SPEED INCREASED & MOVEMENT MADE COOLER ===
      // Faster base rotation
      globeRef.current.rotation.y += delta * 0.15;
      // Add a gentle, slow "celestial wobble" on the x-axis for more dynamic movement
      globeRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.05;
    }
    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.02;
    }
    // Required for damping to work
    if (controlsRef.current) {
      controlsRef.current.update();
    }
  });

  return (
    <>
      <Stars ref={starsRef} radius={200} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <ambientLight intensity={isDarkMode ? 0.3 : 0.9} />
      <directionalLight position={[5, 5, 5]} intensity={1.5} />
      <directionalLight position={[-5, -5, -5]} intensity={0.5} color={theme.palette.primary.main} />
      
      <group ref={globeRef} scale={[scale, scale, scale]}>
        <Sphere args={[1, 64, 64]}>
          <meshStandardMaterial color={isDarkMode ? '#031927' : '#e0f7fa'} metalness={0.1} roughness={0.7} />
        </Sphere>

        {/* === ATMOSPHERIC GLOW MADE COOLER === */}
        {/* Using the custom shader for a nice rim-lighting effect */}
        <Sphere args={[1.02, 64, 64]}>
          <glowMaterial
            glowColor={isDarkMode ? theme.palette.primary.light : theme.palette.primary.main}
            attach="material"
            blending={THREE.AdditiveBlending}
            side={THREE.BackSide}
          />
        </Sphere>
        
        <DataArcs isDarkMode={isDarkMode} />
      </group>
      
      {/* === USER INTERACTION MADE COOLER === */}
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        enableRotate={true}
        rotateSpeed={0.4}
        minDistance={5}
        maxDistance={5}
        enableDamping={true} // Adds inertia to rotation
        dampingFactor={0.05} // How quickly the inertia fades
      />
    </>
  );
}