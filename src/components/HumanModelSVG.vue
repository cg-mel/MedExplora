<template>
  <div class="svg-fallback" v-if="visible" :class="{ 'svg-visible': visible }">
    <div class="svg-container">
      <svg 
        ref="svgElement"
        :viewBox="viewBox"
        class="human-svg"
        @click="onSVGClick"
        @mousemove="onSVGMouseMove"
        @mouseleave="onSVGMouseLeave"
        @keydown="onSVGKeyDown"
        tabindex="0"
        role="img"
        aria-label="Modelo humano anatómico interactivo"
      >
        <!-- Cabeza -->
        <path 
          id="head"
          data-region-id="head"
          class="region-path"
          :class="{ 'region-hovered': hoveredRegion === 'head', 'region-selected': selectedRegion === 'head' }"
          d="M 200,80 Q 200,40 230,30 Q 260,40 260,80 Q 260,120 230,130 Q 200,120 200,80 Z"
          tabindex="0"
          role="button"
          :aria-label="getRegionAriaLabel('head')"
        />
        
        <!-- Torso -->
        <path 
          id="torso"
          data-region-id="torso"
          class="region-path"
          :class="{ 'region-hovered': hoveredRegion === 'torso', 'region-selected': selectedRegion === 'torso' }"
          d="M 180,130 L 180,250 L 280,250 L 280,130 L 230,130 L 200,130 Z"
          tabindex="0"
          role="button"
          :aria-label="getRegionAriaLabel('torso')"
        />

        <!-- BRAZOS (izquierdo + derecho unidos) -->
        <path
          id="arms"
          data-region-id="arms"
          class="region-path"
          :class="{ 'region-hovered': hoveredRegion === 'arms', 'region-selected': selectedRegion === 'arms' }"
          d="M 180,130 L 150,130 L 130,180 L 130,220 L 150,250 L 180,250 L 280,250 L 310,250 L 330,220 L 330,180 L 310,130 L 280,130 Z"
          tabindex="0"
          role="button"
          :aria-label="getRegionAriaLabel('arms')"
        />
        
        <!-- PIERNAS (izquierda + derecha unidas) -->
        <path
          id="legs"
          data-region-id="legs"
          class="region-path"
          :class="{ 'region-hovered': hoveredRegion === 'legs', 'region-selected': selectedRegion === 'legs' }"
          d="M 180,250 L 170,250 L 170,350 L 190,370 L 210,350 L 210,280 L 250,280 L 250,350 L 270,370 L 290,350 L 290,250 L 280,250 Z"
          tabindex="0"
          role="button"
          :aria-label="getRegionAriaLabel('legs')"
        />
        
        <!-- Tooltip para SVG -->
        <text 
          v-if="hoveredRegion && !selectedRegion"
          :x="tooltipX"
          :y="tooltipY"
          class="svg-tooltip"
          text-anchor="middle"
        >
          {{ getRegionDisplayName(hoveredRegion) }}
        </text>
      </svg>
      
      <!-- Leyenda -->
      <div class="svg-legend">
        <h4>Modo SVG (Fallback)</h4>
        <p>Haz clic en las regiones para seleccionarlas</p>
        <p>Usa Tab para navegar con teclado</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

// =============================================
// DEFINIR PROPS Y EMITS (SOLO UNA VEZ)
// =============================================
const props = defineProps({
  selectedRegion: String
})

// Definir todos los emits en una sola llamada
const emit = defineEmits([
  'regionSelected', 
  'regionHovered', 
  'regionContextMenu'
])

// =============================================
// VARIABLES REACTIVAS
// =============================================
const svgElement = ref(null)
const visible = ref(true)
const hoveredRegion = ref(null)
const tooltipPosition = ref({ x: 0, y: 0 })

// =============================================
// COMPUTED PROPERTIES
// =============================================
const viewBox = computed(() => '0 0 460 400')

const tooltipX = computed(() => tooltipPosition.value.x)
const tooltipY = computed(() => tooltipPosition.value.y - 10)

const getRegionDisplayName = (regionId) => {
  const names = {
    'head': 'Cabeza',
    'torso': 'Tórax',
    'arms': 'Brazos',
    'legs': 'Piernas',
  }
  return names[regionId] || regionId
}

const getRegionAriaLabel = (regionId) => {
  return `Seleccionar región ${getRegionDisplayName(regionId)}`
}

// =============================================
// MÉTODOS DE INTERACCIÓN
// =============================================
const onSVGClick = (event) => {
  const regionElement = event.target.closest('[data-region-id]')
  if (regionElement) {
    const regionId = regionElement.getAttribute('data-region-id')
    
    // Emitir ambos eventos
    emit('regionSelected', regionId)
    emit('regionContextMenu', regionId, event)
    
    event.stopPropagation()
  }
}

const onSVGMouseMove = (event) => {
  const regionElement = event.target.closest('[data-region-id]')
  
  if (regionElement) {
    const regionId = regionElement.getAttribute('data-region-id')
    if (hoveredRegion.value !== regionId) {
      hoveredRegion.value = regionId
      emit('regionHovered', regionId)
    }
    
    // Actualizar posición del tooltip
    const svgRect = svgElement.value.getBoundingClientRect()
    tooltipPosition.value = {
      x: event.offsetX,
      y: event.offsetY
    }
  } else {
    if (hoveredRegion.value) {
      hoveredRegion.value = null
      emit('regionHovered', null)
    }
  }
}

const onSVGMouseLeave = () => {
  hoveredRegion.value = null
  emit('regionHovered', null)
}

const onSVGKeyDown = (event) => {
  const regions = ['head', 'torso', 'arms', 'legs']
  const currentIndex = regions.indexOf(props.selectedRegion)
  
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      event.preventDefault()
      const nextIndex = (currentIndex + 1) % regions.length
      emit('regionSelected', regions[nextIndex])
      break
      
    case 'ArrowLeft':
    case 'ArrowUp':
      event.preventDefault()
      const prevIndex = currentIndex === -1 ? regions.length - 1 : (currentIndex - 1 + regions.length) % regions.length
      emit('regionSelected', regions[prevIndex])
      break
      
    case 'Enter':
    case ' ':
      event.preventDefault()
      if (hoveredRegion.value) {
        emit('regionSelected', hoveredRegion.value)
      }
      break
      
    case 'Escape':
      emit('regionSelected', null)
      break
  }
}

// =============================================
// FOCUS MANAGEMENT
// =============================================
const focusFirstRegion = () => {
  if (svgElement.value) {
    const firstRegion = svgElement.value.querySelector('[data-region-id]')
    if (firstRegion) {
      firstRegion.focus()
    }
  }
}

// =============================================
// LIFECYCLE HOOKS
// =============================================
onMounted(() => {
  console.log('🎯 SVG Fallback montado')
  // Dar foco al SVG para navegación por teclado
  if (svgElement.value) {
    svgElement.value.focus()
  }
})

onUnmounted(() => {
  console.log('🧹 SVG Fallback desmontado')
})
</script>

<style scoped>
.svg-fallback {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 50;
}

.svg-container {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  max-width: 90%;
  max-height: 90%;
}

.human-svg {
  width: 100%;
  height: 400px;
  cursor: pointer;
  outline: none;
}

.region-path {
  fill: #4caf50;
  fill-opacity: 0.7;
  stroke: #2e7d32;
  stroke-width: 2;
  transition: all 0.15s ease;
  cursor: pointer;
}

.region-path:hover,
.region-path:focus {
  fill-opacity: 0.9;
  stroke-width: 3;
  stroke: #1b5e20;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.region-path.region-hovered {
  fill: #2196f3;
  fill-opacity: 0.8;
  stroke: #1565c0;
}

.region-path.region-selected {
  fill: #ff9800;
  fill-opacity: 0.9;
  stroke: #ef6c00;
  stroke-width: 4;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { stroke-width: 4; }
  50% { stroke-width: 5; }
  100% { stroke-width: 4; }
}

.svg-tooltip {
  fill: white;
  font-size: 14px;
  font-weight: bold;
  pointer-events: none;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8));
}

.svg-legend {
  margin-top: 15px;
  text-align: center;
  color: #666;
  font-size: 14px;
}

.svg-legend h4 {
  margin: 0 0 8px 0;
  color: #333;
}

.svg-legend p {
  margin: 4px 0;
}

/* Responsive */
@media (max-width: 768px) {
  .svg-container {
    padding: 10px;
  }
  
  .human-svg {
    height: 300px;
  }
}

@media (max-width: 480px) {
  .human-svg {
    height: 250px;
  }
}
</style>