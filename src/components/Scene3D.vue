<template>
  <div ref="container" class="three-container">
    <!-- Canvas se inserta aquí dinámicamente -->
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'

const container = ref(null)

// Variables de Three.js
let scene, camera, renderer, cube
let animationId = null

const initScene = () => {
  // 1. Crear escena
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf0f0f0)

  // 2. Crear cámara
  const containerWidth = container.value.clientWidth
  const containerHeight = container.value.clientHeight
  camera = new THREE.PerspectiveCamera(
    75, // field of view
    containerWidth / containerHeight, // aspect ratio
    0.1, // near plane
    1000 // far plane
  )
  camera.position.z = 5

  // 3. Crear renderer
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(containerWidth, containerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  
  // Limpiar contenedor y agregar el canvas
  container.value.innerHTML = ''
  container.value.appendChild(renderer.domElement)

  // 4. Configurar luces
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(10, 10, 5)
  scene.add(directionalLight)

  // 5. Crear objeto placeholder (cubo)
  const geometry = new THREE.BoxGeometry(2, 2, 2)
  const material = new THREE.MeshPhongMaterial({ 
    color: 0x2196f3,
    transparent: true,
    opacity: 0.8
  })
  cube = new THREE.Mesh(geometry, material)
  scene.add(cube)

  // 6. Iniciar animación
  animate()

  // 7. Manejar redimensionado
  window.addEventListener('resize', handleResize)
}

const animate = () => {
  animationId = requestAnimationFrame(animate)

  // Rotar el cubo placeholder
  if (cube) {
    cube.rotation.x += 0.01
    cube.rotation.y += 0.01
  }

  renderer.render(scene, camera)
}

const handleResize = () => {
  if (!container.value) return

  const containerWidth = container.value.clientWidth
  const containerHeight = container.value.clientHeight

  // Actualizar cámara
  camera.aspect = containerWidth / containerHeight
  camera.updateProjectionMatrix()

  // Actualizar renderer
  renderer.setSize(containerWidth, containerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
}

const cleanup = () => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
  
  if (renderer) {
    renderer.dispose()
  }
}

onMounted(() => {
  initScene()
})

onUnmounted(() => {
  cleanup()
})
</script>

<style scoped>
.three-container {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
</style>