import React, { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, RoundedBox, Sphere } from '@react-three/drei'

const HAND_POSES = {
  open: { thumb: 0.5, index: 0, middle: 0, ring: 0, pinky: 0 },
  fist: { thumb: 1.2, index: 1.5, middle: 1.5, ring: 1.5, pinky: 1.5 },
  thumbs_up: { thumb: -0.2, index: 1.5, middle: 1.5, ring: 1.5, pinky: 1.5 },
  l_shape: { thumb: -0.5, index: 0, middle: 1.5, ring: 1.5, pinky: 1.5 },
  v_shape: { thumb: 1.2, index: 0, middle: 0, ring: 1.5, pinky: 1.5 },
  u_shape: { thumb: 1.2, index: 0, middle: 0, ring: 1.5, pinky: 1.5 },
  three_fingers: { thumb: 1.2, index: 0, middle: 0, ring: 0, pinky: 1.5 },
  point: { thumb: 1.2, index: 0, middle: 1.5, ring: 1.5, pinky: 1.5 },
  call: { thumb: -0.4, index: 1.5, middle: 1.5, ring: 1.5, pinky: 0 },
  o_shape: { thumb: 0.9, index: 1.0, middle: 1.0, ring: 1.0, pinky: 1.0 },
  c_shape: { thumb: 0.6, index: 0.65, middle: 0.65, ring: 0.65, pinky: 0.65 },
  namaste: { thumb: 0.2, index: 0, middle: 0, ring: 0, pinky: 0 },
}

function ArticulatedHand({ poseCode = 'open' }) {
  const groupRef = useRef()
  const pose = HAND_POSES[poseCode] || HAND_POSES.open

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 1.1) * 0.25
    }
  })

  return (
    <group ref={groupRef} position={[0, -0.3, 0]}>
      {/* Palm */}
      <RoundedBox args={[0.9, 1.0, 0.24]} radius={0.1} position={[0, 0, 0]}>
        <meshStandardMaterial color="#f5d0c5" roughness={0.45} />
      </RoundedBox>
      {/* Wrist */}
      <RoundedBox args={[0.55, 0.5, 0.22]} radius={0.08} position={[0, -0.7, 0]}>
        <meshStandardMaterial color="#6366f1" roughness={0.35} />
      </RoundedBox>

      {/* Thumb */}
      <group position={[-0.52, -0.05, 0.05]} rotation={[pose.thumb, 0, 0.55]}>
        <RoundedBox args={[0.18, 0.55, 0.18]} radius={0.07} position={[0, 0.25, 0]}>
          <meshStandardMaterial color="#f5d0c5" roughness={0.45} />
        </RoundedBox>
      </group>

      {/* Index, Middle, Ring, Pinky */}
      {[
        { x: -0.32, h: 0.72, bend: pose.index },
        { x: -0.1, h: 0.82, bend: pose.middle },
        { x: 0.12, h: 0.75, bend: pose.ring },
        { x: 0.34, h: 0.6, bend: pose.pinky },
      ].map((f, idx) => (
        <group key={idx} position={[f.x, 0.5, 0]} rotation={[f.bend, 0, 0]}>
          <RoundedBox args={[0.16, f.h, 0.16]} radius={0.07} position={[0, f.h / 2, 0]}>
            <meshStandardMaterial color="#f5d0c5" roughness={0.45} />
          </RoundedBox>
          <Sphere args={[0.085, 16, 16]} position={[0, f.h, 0]}>
            <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={0.2} />
          </Sphere>
        </group>
      ))}
    </group>
  )
}

export default function SignAvatar3D({ handShapeCode = 'open', label = '' }) {
  return (
    <div className="w-full h-64 rounded-2xl overflow-hidden glass-card relative">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.2, 2.8], fov: 45 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 4, 4]} intensity={1.1} />
        <pointLight position={[-3, 1, 2]} intensity={0.6} color="#06b6d4" />
        <ArticulatedHand poseCode={handShapeCode} />
        <OrbitControls enableZoom={false} />
      </Canvas>
      {label && (
        <div className="absolute top-2 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-600/90 text-white">
          3D Hand Pose: {label}
        </div>
      )}
    </div>
  )
}
