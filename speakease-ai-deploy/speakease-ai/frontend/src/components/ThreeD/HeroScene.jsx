import React, { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, OrbitControls, RoundedBox, Sphere, Torus } from '@react-three/drei'

function SigningCharacter() {
  const rightArmRef = useRef()
  const leftArmRef = useRef()
  const headRef = useRef()

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z = -0.35 + Math.sin(t * 2.2) * 0.35
      rightArmRef.current.rotation.x = -0.4 + Math.cos(t * 1.6) * 0.25
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = 0.35 - Math.sin(t * 2.2 + 0.5) * 0.25
      leftArmRef.current.rotation.x = -0.35 + Math.sin(t * 1.6) * 0.2
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.8) * 0.12
    }
  })

  return (
    <group position={[0, -0.5, 0]}>
      {/* Torso */}
      <RoundedBox args={[0.9, 1.15, 0.5]} radius={0.18} position={[0, 0.2, 0]}>
        <meshStandardMaterial color="#6366f1" roughness={0.3} metalness={0.2} />
      </RoundedBox>

      {/* Head */}
      <group ref={headRef} position={[0, 1.15, 0]}>
        <Sphere args={[0.36, 32, 32]}>
          <meshStandardMaterial color="#f5d0c5" roughness={0.5} />
        </Sphere>
        {/* Eyes */}
        <Sphere args={[0.045, 16, 16]} position={[-0.12, 0.05, 0.31]}>
          <meshStandardMaterial color="#1e293b" />
        </Sphere>
        <Sphere args={[0.045, 16, 16]} position={[0.12, 0.05, 0.31]}>
          <meshStandardMaterial color="#1e293b" />
        </Sphere>
        {/* Headset / AI Band */}
        <Torus args={[0.37, 0.035, 16, 48, Math.PI]} position={[0, 0.05, 0]} rotation={[0, 0, 0]}>
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.4} />
        </Torus>
      </group>

      {/* Right Signing Arm + Hand */}
      <group ref={rightArmRef} position={[0.62, 0.58, 0.1]}>
        <RoundedBox args={[0.2, 0.72, 0.2]} radius={0.08} position={[0, -0.3, 0.1]}>
          <meshStandardMaterial color="#8b5cf6" roughness={0.3} />
        </RoundedBox>
        <Sphere args={[0.14, 20, 20]} position={[0, -0.7, 0.2]}>
          <meshStandardMaterial color="#f5d0c5" roughness={0.4} />
        </Sphere>
      </group>

      {/* Left Signing Arm + Hand */}
      <group ref={leftArmRef} position={[-0.62, 0.58, 0.1]}>
        <RoundedBox args={[0.2, 0.72, 0.2]} radius={0.08} position={[0, -0.3, 0.1]}>
          <meshStandardMaterial color="#ec4899" roughness={0.3} />
        </RoundedBox>
        <Sphere args={[0.14, 20, 20]} position={[0, -0.7, 0.2]}>
          <meshStandardMaterial color="#f5d0c5" roughness={0.4} />
        </Sphere>
      </group>
    </group>
  )
}

function SoundWaveRings() {
  const ring1 = useRef()
  const ring2 = useRef()
  const ring3 = useRef()

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    ;[ring1, ring2, ring3].forEach((ref, i) => {
      if (!ref.current) return
      const s = 1 + ((t * 0.7 + i * 0.33) % 1) * 0.9
      ref.current.scale.set(s, s, s)
    })
  })

  return (
    <group position={[-1.7, 0.4, -0.3]}>
      {/* Microphone Core */}
      <RoundedBox args={[0.26, 0.44, 0.26]} radius={0.12}>
        <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.4} metalness={0.5} roughness={0.2} />
      </RoundedBox>
      <Torus ref={ring1} args={[0.35, 0.02, 12, 48]}>
        <meshStandardMaterial color="#22d3ee" transparent opacity={0.7} />
      </Torus>
      <Torus ref={ring2} args={[0.35, 0.02, 12, 48]}>
        <meshStandardMaterial color="#a855f7" transparent opacity={0.5} />
      </Torus>
      <Torus ref={ring3} args={[0.35, 0.02, 12, 48]}>
        <meshStandardMaterial color="#ec4899" transparent opacity={0.4} />
      </Torus>
    </group>
  )
}

function FloatingCommunicationIcons() {
  return (
    <>
      <Float speed={2} rotationIntensity={0.6} floatIntensity={0.9}>
        <RoundedBox args={[0.45, 0.35, 0.14]} radius={0.08} position={[1.75, 0.85, 0.2]}>
          <meshStandardMaterial color="#3b82f6" emissive="#2563eb" emissiveIntensity={0.3} />
        </RoundedBox>
      </Float>
      <Float speed={2.5} rotationIntensity={0.8} floatIntensity={1.1}>
        <Sphere args={[0.22, 24, 24]} position={[1.65, -0.45, 0.3]}>
          <meshStandardMaterial color="#ec4899" emissive="#db2777" emissiveIntensity={0.3} />
        </Sphere>
      </Float>
      <Float speed={1.8} rotationIntensity={0.5} floatIntensity={0.8}>
        <Torus args={[0.22, 0.07, 16, 32]} position={[-1.55, -0.65, 0.25]}>
          <meshStandardMaterial color="#a855f7" emissive="#9333ea" emissiveIntensity={0.35} />
        </Torus>
      </Float>
    </>
  )
}

export default function HeroScene() {
  return (
    <div className="w-full h-[360px] md:h-[460px] rounded-3xl overflow-hidden glass-card relative">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.4, 4.2], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 4]} intensity={1.2} />
        <pointLight position={[-4, -2, 3]} intensity={0.8} color="#22d3ee" />
        <SigningCharacter />
        <SoundWaveRings />
        <FloatingCommunicationIcons />
        <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 1.8} minPolarAngle={Math.PI / 3} />
      </Canvas>
      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pointer-events-none">
        <span className="px-2.5 py-1 rounded-full bg-white/70 dark:bg-slate-900/70 backdrop-blur">
          Interactive 3D Signing Avatar — Drag to Rotate
        </span>
      </div>
    </div>
  )
}
