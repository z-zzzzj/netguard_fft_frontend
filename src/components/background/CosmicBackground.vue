<template>
  <div id="container"></div>
  <div class="glow-overlay"></div>
  
</template>
<script setup>
import * as THREE from 'three'
import { onMounted, onBeforeUnmount } from 'vue'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

let scene, camera, renderer, composer
let particleLayers = []
let time = 0
const mouse = new THREE.Vector3(0, 0, 0)
const targetMouse = new THREE.Vector3(0, 0, 0)
const mouseRadius = 20
let ripples = []

const layersConfig = [
  { count: 20000, size: 0.3, colorRange: { hue: [0.75, 0.9], sat: [0.7, 1], light: [0.5, 0.7] }, rotationSpeed: 0.001 },
  { count: 25000, size: 0.2, colorRange: { hue: [0.45, 0.6], sat: [0.6, 0.8], light: [0.4, 0.6] }, rotationSpeed: 0.0005 }
]

function createParticleSystem(config) {
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(config.count * 3)
  const colors = new Float32Array(config.count * 3)
  const basePositions = new Float32Array(config.count * 3)
  const baseColors = new Float32Array(config.count * 3)
  for (let i = 0; i < config.count; i++) {
    const i3 = i * 3
    const radius = 10 + Math.random() * 100
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const x = radius * Math.sin(phi) * Math.cos(theta)
    const y = radius * Math.sin(phi) * Math.sin(theta)
    const z = radius * Math.cos(phi)
    positions[i3] = x
    positions[i3 + 1] = y
    positions[i3 + 2] = z
    basePositions[i3] = x
    basePositions[i3 + 1] = y
    basePositions[i3 + 2] = z
    const dist = Math.sqrt(x * x + y * y + z * z) / 110
    const hue = THREE.MathUtils.lerp(config.colorRange.hue[0], config.colorRange.hue[1], dist)
    const sat = THREE.MathUtils.lerp(config.colorRange.sat[0], config.colorRange.sat[1], dist)
    const light = THREE.MathUtils.lerp(config.colorRange.light[0], config.colorRange.light[1], dist)
    const color = new THREE.Color().setHSL(hue, sat, light)
    colors[i3] = color.r
    colors[i3 + 1] = color.g
    colors[i3 + 2] = color.b
    baseColors[i3] = color.r
    baseColors[i3 + 1] = color.g
    baseColors[i3 + 2] = color.b
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const textureLoader = new THREE.TextureLoader()
  const particleTexture = textureLoader.load('https://placehold.co/32x32/ffffff/ffffff.png?text=+')
  const material = new THREE.PointsMaterial({
    size: config.size,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    map: particleTexture
  })
  const points = new THREE.Points(geometry, material)
  points.userData = {
    velocities: new Float32Array(config.count * 3),
    basePositions,
    baseColors,
    colorVelocities: new Float32Array(config.count * 3),
    rotationSpeed: config.rotationSpeed
  }
  return points
}

function createRipple(x, y) {
  ripples.push({ x, y, radius: 0, strength: 2.5, maxRadius: mouseRadius * 4, speed: 4, color: new THREE.Color(0xffffff) })
}

function init() {
  const container = document.getElementById('container')
  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x020108, 0.008)
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
  camera.position.z = 100
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setClearColor(0x020108)
  container.appendChild(renderer.domElement)

  const renderScene = new RenderPass(scene, camera)
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85)
  bloomPass.threshold = 0
  bloomPass.strength = 1.2
  bloomPass.radius = 0.5
  composer = new EffectComposer(renderer)
  composer.addPass(renderScene)
  composer.addPass(bloomPass)

  layersConfig.forEach(config => {
    const particles = createParticleSystem(config)
    particleLayers.push(particles)
    scene.add(particles)
  })

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('click', onClick)
  window.addEventListener('resize', onWindowResize)
}

function updateParticles() {
  mouse.lerp(targetMouse, 0.05)
  ripples = ripples.filter(r => { r.radius += r.speed; r.strength *= 0.96; return r.radius < r.maxRadius })
  particleLayers.forEach(layer => {
    const positions = layer.geometry.attributes.position.array
    const colors = layer.geometry.attributes.color.array
    const { velocities, basePositions, baseColors, colorVelocities } = layer.userData
    const total = positions.length / 3
    for (let i = 0; i < total; i++) {
      const i3 = i * 3
      const px = positions[i3], py = positions[i3 + 1], pz = positions[i3 + 2]
      let totalForce = new THREE.Vector3()
      let colorShift = new THREE.Vector3()
      const mouseDist = mouse.distanceTo(new THREE.Vector3(px, py, pz))
      if (mouseDist < mouseRadius) {
        const f = (1 - mouseDist / mouseRadius) * 0.1
        const dir = new THREE.Vector3(px, py, pz).sub(mouse).normalize()
        totalForce.add(dir.multiplyScalar(f))
        const ci = (1 - mouseDist / mouseRadius) * 0.8
        colorShift.set(ci, ci, ci)
      }
      ripples.forEach(r => {
        const d = Math.hypot(r.x - px, r.y - py)
        const w = 15
        if (Math.abs(d - r.radius) < w) {
          const falloff = 1 - Math.abs(d - r.radius) / w
          const rf = r.strength * falloff * 0.1
          const dir = new THREE.Vector3(px, py, pz).sub(new THREE.Vector3(r.x, r.y, pz)).normalize()
          totalForce.add(dir.multiplyScalar(rf))
          const rc = new THREE.Vector3(r.color.r, r.color.g, r.color.b)
          colorShift.add(rc.multiplyScalar(falloff * r.strength))
        }
      })
      velocities[i3] += totalForce.x
      velocities[i3 + 1] += totalForce.y
      velocities[i3 + 2] += totalForce.z
      const returnForce = 0.02
      velocities[i3] += (basePositions[i3] - px) * returnForce
      velocities[i3 + 1] += (basePositions[i3 + 1] - py) * returnForce
      velocities[i3 + 2] += (basePositions[i3 + 2] - pz) * returnForce
      const damping = 0.94
      velocities[i3] *= damping
      velocities[i3 + 1] *= damping
      velocities[i3 + 2] *= damping
      positions[i3] += velocities[i3]
      positions[i3 + 1] += velocities[i3 + 1]
      positions[i3 + 2] += velocities[i3 + 2]
      colorVelocities[i3] += colorShift.x
      colorVelocities[i3 + 1] += colorShift.y
      colorVelocities[i3 + 2] += colorShift.z
      const crf = 0.05
      colorVelocities[i3] += (baseColors[i3] - colors[i3]) * crf
      colorVelocities[i3 + 1] += (baseColors[i3 + 1] - colors[i3 + 1]) * crf
      colorVelocities[i3 + 2] += (baseColors[i3 + 2] - colors[i3 + 2]) * crf
      const cd = 0.9
      colorVelocities[i3] *= cd
      colorVelocities[i3 + 1] *= cd
      colorVelocities[i3 + 2] *= cd
      colors[i3] += colorVelocities[i3]
      colors[i3 + 1] += colorVelocities[i3 + 1]
      colors[i3 + 2] += colorVelocities[i3 + 2]
    }
    layer.geometry.attributes.position.needsUpdate = true
    layer.geometry.attributes.color.needsUpdate = true
  })
}

function animate() {
  const id = requestAnimationFrame(animate)
  time += 0.01
  updateParticles()
  particleLayers.forEach(layer => { layer.rotation.y += layer.userData.rotationSpeed; layer.rotation.x = Math.sin(time * 0.1) * 0.05 })
  camera.position.x = Math.sin(time * 0.2) * 2
  camera.position.y = Math.cos(time * 0.3) * 2
  camera.lookAt(scene.position)
  composer.render()
  return id
}

function onMouseMove(event) {
  targetMouse.x = (event.clientX / window.innerWidth) * 2 - 1
  targetMouse.y = -(event.clientY / window.innerHeight) * 2 + 1
  const vector = new THREE.Vector3(targetMouse.x, targetMouse.y, 0.5)
  vector.unproject(camera)
  const dir = vector.sub(camera.position).normalize()
  const distance = -camera.position.z / dir.z
  const pos = camera.position.clone().add(dir.multiplyScalar(distance))
  targetMouse.copy(pos)
}

function onClick(event) {
  const clickMouse = new THREE.Vector2()
  clickMouse.x = (event.clientX / window.innerWidth) * 2 - 1
  clickMouse.y = -(event.clientY / window.innerHeight) * 2 + 1
  const vector = new THREE.Vector3(clickMouse.x, clickMouse.y, 0.5)
  vector.unproject(camera)
  const dir = vector.sub(camera.position).normalize()
  const distance = -camera.position.z / dir.z
  const pos = camera.position.clone().add(dir.multiplyScalar(distance))
  createRipple(pos.x, pos.y)
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  composer.setSize(window.innerWidth, window.innerHeight)
}

let rafId
onMounted(() => { init(); rafId = animate() })
onBeforeUnmount(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('click', onClick)
  window.removeEventListener('resize', onWindowResize)
  if (rafId) cancelAnimationFrame(rafId)
  composer && composer.reset()
  renderer && renderer.dispose()
  particleLayers.forEach(layer => { layer.geometry.dispose(); (layer.material && layer.material.dispose) && layer.material.dispose() })
})
</script>
<style scoped>
#container { position: fixed; width: 100%; height: 100%; background: radial-gradient(circle at 50% 50%, #1a0632 0%, #140426 25%, #0c021a 50%, #06020e 75%, #020108 100%); inset: 0; z-index: 1 }
canvas { display: block; width: 100%; height: 100% }
.glow-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; background: radial-gradient(circle at 50% 50%, rgba(120,50,255,0.05) 0%, rgba(80,40,200,0.03) 40%, transparent 70%); mix-blend-mode: screen; z-index: 2 }
</style>