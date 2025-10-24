<template>
  <div class="scene-wrapper">
    <div ref="container" class="scene-container"></div>
    
    <!-- Breadcrumbs de navegación -->
    <NavigationBreadcrumbs />

    <!-- Overlay de UI -->
    <div class="ui-overlay">
      <!-- Panel de información -->
      <v-card class="info-panel" v-if="selectedRegion">
        <v-card-text>
          <strong>Nombre:</strong> {{ formatRegionName(selectedRegion) }}<br>
          <v-btn @click="exploreRegion" color="primary" class="mt-2" block>
            Explorar {{ formatRegionName(selectedRegion) }}
          </v-btn>
        </v-card-text>
      </v-card>
      
      <!-- Panel de controles de cámara -->
      <v-card class="camera-controls-panel">
        <v-card-title class="py-2">Vistas Predefinidas</v-card-title>
        <v-card-text class="py-2">          
          <!-- Presets rápidos -->
          <div class="preset-buttons">
            <v-btn 
              v-for="preset in quickPresets" 
              :key="preset.name"
              @click="applyPreset(preset.name)"
              color="primary" 
              size="small" 
              class="mb-1"
              block
            >
              <v-icon start>{{ preset.icon }}</v-icon>
              {{ preset.label }}
            </v-btn>
          </div>
          
          <v-divider class="my-2"></v-divider>
          
          <!-- Presets por regiones -->
          <div class="region-presets">
            <div class="preset-group">
              <strong class="text-caption">Regiones Principales:</strong>
              <div class="preset-grid">
                <v-btn 
                  v-for="preset in regionPresets" 
                  :key="preset.name"
                  @click="applyPreset(preset.name)"
                  color="secondary" 
                  size="x-small" 
                  class="preset-btn"
                >
                  {{ preset.label }}
                </v-btn>
              </div>
            </div>
          </div>
          
          <v-divider class="my-2"></v-divider>
          
          <div class="control-info">
            <small class="text-caption">
              <strong>Presets:</strong> Vistas predefinidas<br>
              <strong>URL:</strong> Compartible con vista actual
            </small>
          </div>
        </v-card-text>
      </v-card>
    </div>

    <!-- Menú contextual -->
    <RegionContextMenu
      :is-visible="showContextMenu"
      :region-id="contextMenuRegion?.id"
      :region-name="contextMenuRegion?.name"
      :position="contextMenuPosition"
      :mode="contextMenuMode"
      @close="closeContextMenu"
      @sistemaSelected="onSistemaSelected"
      @tecnicaSelected="onTecnicaSelected"
    />

    <!-- Panel de pruebas -->
    <TestPanel />
    
    <!-- Fallback SVG -->
    <HumanModelSVG 
      v-if="showSVGFallback"
      :selectedRegion="selectedRegion"
      @regionSelected="onSVGRegionSelected"
      @regionHovered="onSVGRegionHovered"
      @regionContextMenu="onSVGRegionContextMenu"
    />
  </div>
</template>

<script setup>
// =============================================
// IMPORTAR FUNCIONES DE VUE - ESTO FALTABA
// =============================================
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as THREE from 'three'
import { ModelLoader } from '../utils/ModelLoader.js'
import { CameraControls } from '../utils/CameraControls.js'
import { RaycastSystem } from '../utils/RaycastSystem.js'
import { OutlineEffect } from '../utils/OutlineEffect.js'
import { TooltipManager } from '../utils/TooltipManager.js'
import { CameraPresets } from '../utils/CameraPresets.js'
import { navigationFlowService } from '../services/NavigationFlowService.js'
import { taxonomyService } from '../services/TaxonomyService.js'
import TestPanel from './TestPanel.vue'
import HumanModelSVG from './HumanModelSVG.vue'
import RegionContextMenu from './RegionContextMenu.vue'
import NavigationBreadcrumbs from './NavigationBreadcrumbs.vue'

// =============================================
// VARIABLES REACTIVAS
// =============================================
const router = useRouter()
const container = ref(null)

// Estado reactivo
const selectedRegion = ref(null)
const hoveredRegion = ref(null)
const fps = ref(0)
const showSVGFallback = ref(false)
const is3DInitialized = ref(false)
const currentPreset = ref(null)
const canGoBack = ref(false)
const canGoForward = ref(false)
const historyCount = ref(0)

// Estado del menú contextual
const showContextMenu = ref(false)
const contextMenuRegion = ref(null)
const contextMenuPosition = ref({ x: 0, y: 0 })
const contextMenuMode = ref('anchored') // 'anchored' | 'panel'

// Variables de Three.js
let scene, camera, renderer
let animationId = null
let modelLoader, cameraControls, raycastSystem, outlineEffect, tooltipManager, cameraPresets

// =============================================
// COMPUTED PROPERTIES
// =============================================
const formatRegionName = (regionName) => {
  const regionNames = {
    'head': 'Cabeza',
    'torso': 'Tórax',
    'arms': 'Brazos',
    'legs': 'Piernas',
  }
  return regionNames[regionName] || regionName
}

const quickPresets = computed(() => [
  { name: 'full_body', label: 'Cuerpo Completo', icon: 'mdi-human' },
  { name: 'head', label: 'Cabeza', icon: 'mdi-head' },
  { name: 'torso', label: 'Tórax', icon: 'mdi-heart' },
  { name: 'extremities', label: 'Extremidades', icon: 'mdi-arm-flex' }
])

const regionPresets = computed(() => [
  { name: 'abdomen', label: 'Abdomen' },
  { name: 'arms', label: 'Brazos' },
  { name: 'legs', label: 'Piernas' }
])

// =============================================
// MÉTODOS PRINCIPALES
// =============================================
const initScene = async () => {
  console.log('🎥 Inicializando escena 3D...')
  
  await nextTick()
  
  if (!container.value) {
    console.error('❌ Contenedor no encontrado')
    showSVGFallback.value = true
    return
  }

  try {
    // Verificar WebGL
    if (!isWebGLAvailable()) {
      console.warn('⚠️ WebGL no disponible, usando fallback SVG')
      showSVGFallback.value = true
      return
    }

    console.log('✅ WebGL disponible, inicializando Three.js...')

    // 1. Crear escena
    scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf8f9fa)

    // 2. Crear cámara
    const containerWidth = container.value.clientWidth
    const containerHeight = container.value.clientHeight
    camera = new THREE.PerspectiveCamera(75, containerWidth / containerHeight, 0.1, 1000)
    camera.position.set(0, 1, 8)

    // 3. Crear renderer
    renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      powerPreference: "high-performance"
    })
    renderer.setSize(containerWidth, containerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    
    // Limpiar contenedor de forma segura
    if (container.value) {
      container.value.innerHTML = ''
      container.value.appendChild(renderer.domElement)
    }

    // 4. Configurar luces
    setupLights()

    // 5. Cargar modelo humano
    await loadHumanModel()

    // 6. Iniciar animación
    animate()
    
    // 7. Manejar redimensionado
    window.addEventListener('resize', handleResize)
    
    is3DInitialized.value = true
    console.log('✅ Escena 3D inicializada correctamente')
    
  } catch (error) {
    console.error('❌ Error inicializando escena 3D:', error)
    showSVGFallback.value = true
  }
}

const isWebGLAvailable = () => {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    return !!(window.WebGLRenderingContext && gl)
  } catch (e) {
    return false
  }
}

const setupLights = () => {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(5, 10, 7)
  scene.add(directionalLight)

  const backLight = new THREE.DirectionalLight(0xffffff, 0.3)
  backLight.position.set(-5, 5, -5)
  scene.add(backLight)
}

const loadHumanModel = () => {
  return new Promise((resolve) => {
    modelLoader = new ModelLoader()
    modelLoader.loadHumanModel(
      scene,
      (regions) => {
        console.log('✅ Modelo humano cargado. Regiones:', regions)
        initializeSystems()
        resolve()
      },
      (progress) => {
        console.log('📦 Cargando modelo:', progress)
      },
      (error) => {
        console.error('❌ Error cargando modelo 3D:', error)
        showSVGFallback.value = true
        resolve()
      }
    )
  })
}

const initializeSystems = () => {
  console.log('🎯 Inicializando sistemas de control...')
  
  try {
    // Inicializar controles de cámara
    cameraControls = new CameraControls(camera, renderer.domElement)
    cameraControls.addEventListener('cameraChanged', onCameraChanged)
    
    // Inicializar sistema de raycasting
    raycastSystem = new RaycastSystem(camera, renderer.domElement, scene)
    raycastSystem.addEventListener('regionHovered', onRegionHovered)
    raycastSystem.addEventListener('regionSelected', onRegionSelected)
    
    // Inicializar sistema de outline
    outlineEffect = new OutlineEffect(renderer, scene, camera)
    
    // Inicializar tooltip manager
    tooltipManager = new TooltipManager()
    
    // Inicializar presets de cámara
    cameraPresets = new CameraPresets(cameraControls)
    
    // Configurar eventos de teclado
    setupKeyboardEvents()
    
    // Actualizar estado inicial
    updatePresetState()
    
    console.log('✅ Todos los sistemas inicializados correctamente')
  } catch (error) {
    console.error('❌ Error inicializando sistemas:', error)
    showSVGFallback.value = true
  }
}

// =============================================
// MÉTODOS DEL MENÚ CONTEXTUAL
// =============================================
const openContextMenu = (regionId, event) => {
  // Determinar modo según el dispositivo
  const isMobile = window.innerWidth < 768
  contextMenuMode.value = isMobile ? 'panel' : 'anchored'
  
  // Configurar posición
  if (event && contextMenuMode.value === 'anchored') {
    contextMenuPosition.value = {
      x: event.clientX,
      y: event.clientY
    }
  }
  
  contextMenuRegion.value = {
    id: regionId,
    name: regionId
  }
  
  showContextMenu.value = true
  
  console.log(`📋 Abriendo menú contextual para región: ${regionId}`)
}

const closeContextMenu = () => {
  showContextMenu.value = false
  contextMenuRegion.value = null
  console.log('📋 Menú contextual cerrado')
}

const onSistemaSelected = async (data) => {
  console.log('🎯 Sistema seleccionado desde menú:', data)
  
  const success = await navigationFlowService.handleSistemaSelected(
    data.sistema, 
    data.regionId
  )
  
  if (success) {
    // Actualizar URL
    updateURLForSistema(data.regionId, data.sistema.id)
    
    // Mostrar técnicas
    showTecnicasForSistema(data.sistema)
  }
}

const onTecnicaSelected = async (data) => {
  console.log('🎯 Técnica seleccionada desde menú:', data)
  
  const success = await navigationFlowService.handleTecnicaSelected(
    data.tecnica, 
    data.sistema, 
    data.regionId
  )
  
  if (success) {
    // Actualizar URL
    updateURLForTecnica(data.regionId, data.sistema.id, data.tecnica.id)
    
    // Mostrar detalles
    showTecnicaDetails(data.tecnica)
  }
}

const showTecnicasForSistema = (sistema) => {
  alert(`Mostrando técnicas para: ${sistema.displayName}`)
}

const showTecnicaDetails = (tecnica) => {
  alert(`Mostrando detalles de: ${tecnica.displayName}\n\n${tecnica.description}`)
}

// =============================================
// MÉTODOS DE INTERACCIÓN 3D
// =============================================
const onCameraChanged = (event) => {
  // console.log('📷 Camera state changed')
}

const onRegionHovered = (event) => {
  if (event.regionId && event.originalEvent) {
    tooltipManager.show(event.regionId, event.originalEvent.clientX, event.originalEvent.clientY)
  } else {
    tooltipManager.hide()
  }
}

const onRegionSelected = async (event) => {
  if (event.regionId) {
    const success = await navigationFlowService.handleRegionSelected(
      event.regionId, 
      event.originalEvent
    )

    if (success) {
      selectRegion(event.regionId, event.intersect?.object)
      
      // Actualizar URL
      updateURLForRegion(event.regionId)
      
      // Abrir menú contextual
      openContextMenu(event.regionId, event.originalEvent)
    }
  }
}

const onSVGRegionSelected = (regionId) => {
  selectRegion(regionId)
}

const onSVGRegionHovered = (regionId) => {
  // Manejar hover del SVG si es necesario
}

const onSVGRegionContextMenu = (regionId, event) => {
  openContextMenu(regionId, event)
}

const selectRegion = (regionId, object = null) => {
  // Deseleccionar anterior
  if (selectedRegion.value) {
    if (outlineEffect) {
      outlineEffect.deselectObject()
    }
  }
  
  selectedRegion.value = regionId
  
  // Aplicar outline si tenemos el objeto 3D
  if (object && outlineEffect) {
    outlineEffect.selectObject(object)
  }
  
  console.log('🎯 Región seleccionada:', regionId)
}

// =============================================
// ACTUALIZACIÓN DE URLS
// =============================================
const updateURLForRegion = (regionId) => {
  router.push(`/region/${regionId}`)
}

const updateURLForSistema = (regionId, sistemaId) => {
  router.push(`/region/${regionId}/sistema/${sistemaId}`)
}

const updateURLForTecnica = (regionId, sistemaId, tecnicaId) => {
  router.push(`/region/${regionId}/sistema/${sistemaId}/tecnica/${tecnicaId}`)
}

// =============================================
// MÉTODOS DE CONTROL DE CÁMARA
// =============================================
const setupKeyboardEvents = () => {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      clearSelection()
    }
    
    // Navegación con teclado para presets
    if (event.altKey) {
      switch(event.key) {
        case 'ArrowLeft':
          event.preventDefault()
          goBack()
          break
        case 'ArrowRight':
          event.preventDefault()
          goForward()
          break
        case '1':
          event.preventDefault()
          applyPreset('full_body')
          break
        case '2':
          event.preventDefault()
          applyPreset('head')
          break
        case '3':
          event.preventDefault()
          applyPreset('torso')
          break
      }
    }
  })
}

const updatePresetState = () => {
  if (cameraPresets) {
    currentPreset.value = cameraPresets.getCurrentPreset()
    canGoBack.value = cameraPresets.canGoBack()
    canGoForward.value = cameraPresets.canGoForward()
    historyCount.value = cameraPresets.history ? cameraPresets.history.length : 0
  }
}

const applyPreset = async (presetName) => {
  if (cameraPresets) {
    await cameraPresets.applyPreset(presetName)
    updatePresetState()
  }
}

const focusOnRegion = (regionId) => {
  if (cameraPresets && cameraPresets.presets.has(regionId)) {
    applyPreset(regionId)
  } else {
    // Preset por defecto para regiones sin preset específico
    applyPreset('full_body')
  }
}

const goBack = async () => {
  if (cameraPresets && await cameraPresets.goBack()) {
    updatePresetState()
  }
}

const goForward = async () => {
  if (cameraPresets && await cameraPresets.goForward()) {
    updatePresetState()
  }
}

const resetCamera = () => {
  if (cameraControls) {
    cameraControls.reset()
  }
}

const clearSelection = () => {
  selectedRegion.value = null
  hoveredRegion.value = null
  
  if (outlineEffect) {
    outlineEffect.deselectObject()
  }
  
  if (tooltipManager) {
    tooltipManager.hide()
  }
  
  console.log('🗑️ Selección limpiada')
}

const exploreRegion = () => {
  if (selectedRegion.value) {
    alert(`Iniciando exploración detallada de: ${formatRegionName(selectedRegion.value)}`)
  }
}

// =============================================
// ANIMACIÓN Y RENDERIZADO
// =============================================
let frameCount = 0
let lastTime = performance.now()

const calculateFPS = () => {
  frameCount++
  const currentTime = performance.now()
  
  if (currentTime >= lastTime + 1000) {
    fps.value = Math.round((frameCount * 1000) / (currentTime - lastTime))
    frameCount = 0
    lastTime = currentTime
  }
}

const animate = () => {
  animationId = requestAnimationFrame(animate)
  
  calculateFPS()
  
  // Actualizar controles de cámara
  if (cameraControls) {
    cameraControls.updateCamera()
  }
  
  // Actualizar outline
  if (outlineEffect) {
    outlineEffect.update()
  }
  
  // Actualizar estado de presets
  updatePresetState()
  
  // Renderizar la escena
  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
}

const handleResize = () => {
  if (!container.value || !camera || !renderer) return

  const containerWidth = container.value.clientWidth
  const containerHeight = container.value.clientHeight

  camera.aspect = containerWidth / containerHeight
  camera.updateProjectionMatrix()

  renderer.setSize(containerWidth, containerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
}

// =============================================
// MANEJO DE EVENTOS EXTERNOS
// =============================================
const handleClickOutside = (event) => {
  if (showContextMenu.value && !event.target.closest('.region-context-menu')) {
    closeContextMenu()
  }
}

// =============================================
// LIFECYCLE HOOKS
// =============================================
let unsubscribeFlow = null

onMounted(() => {
  console.log('🚀 Montando componente EnhancedHumanModel...')
  document.addEventListener('click', handleClickOutside)
  
  // Suscribirse a eventos del flujo de navegación
  unsubscribeFlow = navigationFlowService.onRegionSelected((data) => {
    console.log('📥 Región seleccionada vía flujo:', data.regionId)
  })

  navigationFlowService.onSystemSelected((data) => {
    console.log('📥 Sistema seleccionado vía flujo:', data.sistema.displayName)
  })
  
  navigationFlowService.onTechSelected((data) => {
    console.log('📥 Técnica seleccionada vía flujo:', data.tecnica.displayName)
  })

  initScene()
})

onUnmounted(() => {
  console.log('🧹 Desmontando componente EnhancedHumanModel...')
  document.removeEventListener('click', handleClickOutside)
  
  if (unsubscribeFlow) {
    unsubscribeFlow()
  }
  
  cleanup()
})

// =============================================
// LIMPIEZA
// =============================================
const cleanup = () => {
  console.log('🧹 Limpiando componente...')
  
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  
  window.removeEventListener('resize', handleResize)
  
  if (cameraControls) {
    cameraControls.dispose()
  }
  
  if (raycastSystem) {
    raycastSystem.dispose()
  }
  
  if (outlineEffect) {
    outlineEffect.dispose()
  }
  
  if (tooltipManager) {
    tooltipManager.dispose()
  }
  
  if (cameraPresets) {
    cameraPresets.dispose()
  }
  
  if (renderer) {
    if (container.value && renderer.domElement.parentNode === container.value) {
      container.value.removeChild(renderer.domElement)
    }
    renderer.dispose()
  }
  
  is3DInitialized.value = false
}
</script>

<style scoped>
.scene-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.scene-container {
  width: 100%;
  height: 100%;
  cursor: grab;
  position: relative;
  z-index: 1;
}

.scene-container:active {
  cursor: grabbing;
}

.ui-overlay {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 100;
  pointer-events: none;
}

.ui-overlay > * {
  pointer-events: auto;
}

.info-panel, .camera-controls-panel {
  max-width: 300px;
  margin-bottom: 20px;
  background: rgba(255, 255, 255, 0.95);
}

.history-controls {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.history-controls .v-btn {
  flex: 1;
}

.preset-buttons {
  margin-bottom: 12px;
}

.preset-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  margin-top: 8px;
}

.preset-btn {
  min-width: auto;
  font-size: 0.7rem;
}

.status-indicators {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.selection-indicator {
  background-color: #4caf50 !important;
  color: white !important;
}

.preset-indicator {
  background-color: #2196f3 !important;
  color: white !important;
}

.warning-indicator {
  background-color: #ff9800 !important;
  color: white !important;
}

.svg-indicator {
  background-color: #9c27b0 !important;
  color: white !important;
}
</style>