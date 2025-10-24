<template>
  <div 
    v-if="isVisible"
    ref="menuElement"
    class="region-context-menu"
    :class="{
      'menu-anchored': mode === 'anchored',
      'menu-panel': mode === 'panel',
      'menu-loading': isLoading
    }"
    :style="menuStyle"
    @keydown="handleKeydown"
    tabindex="0"
    role="menu"
    :aria-label="`Menú para región ${currentRegionDisplayName}`"
  >
    <!-- Header del menú -->
    <div class="menu-header">
      <h3 class="menu-title">{{ currentRegionDisplayName }}</h3>
      <v-btn 
        icon 
        @click="closeMenu" 
        size="x-small"
        class="close-btn"
        aria-label="Cerrar menú"
      >
        <v-icon>mdi-close</v-icon>
      </v-btn>
    </div>

    <v-divider></v-divider>

    <!-- Estados del menú -->
    <div v-if="isLoading" class="menu-state loading-state">
      <v-progress-circular indeterminate color="primary"></v-progress-circular>
      <p>Cargando sistemas...</p>
    </div>

    <div v-else-if="hasError" class="menu-state error-state">
      <v-icon color="error" size="large">mdi-alert-circle</v-icon>
      <p>No se pudieron cargar los sistemas</p>
      <v-btn @click="retryLoad" color="primary" size="small">
        Reintentar
      </v-btn>
    </div>

    <div v-else-if="sistemas.length === 0" class="menu-state empty-state">
      <v-icon color="grey" size="large">mdi-information</v-icon>
      <p>No hay sistemas disponibles para esta región</p>
    </div>

    <!-- Navegación de sistemas -->
    <div v-else-if="currentView === 'sistemas'" class="sistemas-view">
      <div class="view-header">
        <span class="view-title">Sistemas</span>
        <span class="view-subtitle">Selecciona un sistema para ver técnicas</span>
      </div>
      
      <div class="sistemas-list" role="listbox" aria-label="Lista de sistemas">
        <div
          v-for="(sistema, index) in sistemas"
          :key="sistema.id"
          :class="[
            'sistema-item',
            { 
              'sistema-item-selected': selectedIndex === index,
              'sistema-item-has-techniques': sistema.techniques.length > 0
            }
          ]"
          @click="selectSistema(sistema)"
          @mouseenter="selectedIndex = index"
          role="option"
          :aria-selected="selectedIndex === index"
        >
          <div class="sistema-content">
            <v-icon class="sistema-icon" color="primary">mdi-cog</v-icon>
            <div class="sistema-info">
              <div class="sistema-name">{{ sistema.displayName }}</div>
              <div class="sistema-description">{{ sistema.description }}</div>
              <div class="sistema-meta">
                {{ sistema.techniques.length }} técnica(s) disponible(s)
              </div>
            </div>
            <v-icon v-if="sistema.techniques.length > 0" class="sistema-arrow">
              mdi-chevron-right
            </v-icon>
          </div>
        </div>
      </div>
    </div>

    <!-- Navegación de técnicas -->
    <div v-else-if="currentView === 'tecnicas'" class="tecnicas-view">
      <div class="view-header">
        <div class="view-navigation">
          <v-btn 
            icon 
            @click="goBackToSistemas"
            size="small"
            aria-label="Volver a sistemas"
          >
            <v-icon>mdi-arrow-left</v-icon>
          </v-btn>
          <span class="view-title">Técnicas - {{ selectedSistema?.displayName }}</span>
        </div>
        <span class="view-subtitle">Selecciona una técnica para ver detalles</span>
      </div>
      
      <div class="tecnicas-list" role="listbox" aria-label="Lista de técnicas">
        <div
          v-for="(tecnica, index) in tecnicas"
          :key="tecnica.id"
          :class="[
            'tecnica-item',
            { 'tecnica-item-selected': selectedIndex === index }
          ]"
          @click="selectTecnica(tecnica)"
          @mouseenter="selectedIndex = index"
          role="option"
          :aria-selected="selectedIndex === index"
        >
          <div class="tecnica-content">
            <v-icon class="tecnica-icon" color="secondary">mdi-stethoscope</v-icon>
            <div class="tecnica-info">
              <div class="tecnica-name">{{ tecnica.displayName }}</div>
              <div class="tecnica-description">{{ tecnica.description }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer del menú -->
    <v-divider></v-divider>
    <div class="menu-footer">
      <small class="keyboard-hints">
        <v-icon small>mdi-keyboard</v-icon>
        ↑/↓ navegar • Enter seleccionar • Esc cerrar
      </small>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { taxonomyService } from '../services/TaxonomyService.js'

const props = defineProps({
  isVisible: Boolean,
  regionId: String,
  regionName: String,
  position: Object,
  mode: {
    type: String,
    default: 'anchored',
    validator: (value) => ['anchored', 'panel'].includes(value)
  }
})

const emit = defineEmits(['close', 'sistemaSelected', 'tecnicaSelected'])

// Estado del menú
const menuElement = ref(null)
const sistemas = ref([])
const tecnicas = ref([])
const selectedSistema = ref(null)
const selectedIndex = ref(0)
const currentView = ref('sistemas')
const isLoading = ref(false)
const hasError = ref(false)

// Computed
const currentRegionDisplayName = computed(() => {
  const names = {
    'head': 'Cabeza y Cuello',
    'torax': 'Tórax',
    'abdomen': 'Abdomen',
    'extremidades_superiores': 'Extremidades Superiores',
    'extremidades_inferiores': 'Extremidades Inferiores'
  }
  return names[props.regionId] || props.regionName || props.regionId
})

const menuStyle = computed(() => {
  if (props.mode === 'panel') {
    return {
      right: '20px',
      top: '20px',
      width: '350px'
    }
  }
  
  // Modo anclado
  return {
    left: `${props.position?.x || 0}px`,
    top: `${props.position?.y || 0}px`
  }
})

// Métodos
const loadSistemas = async () => {
  if (!props.regionId) return
  
  isLoading.value = true
  hasError.value = false
  
  try {
    sistemas.value = await taxonomyService.getSistemasByRegion(props.regionId)
    selectedIndex.value = 0
    currentView.value = 'sistemas'
  } catch (error) {
    console.error('Error cargando sistemas:', error)
    hasError.value = true
    sistemas.value = []
  } finally {
    isLoading.value = false
  }
}

const selectSistema = async (sistema) => {
  if (sistema.techniques.length === 0) {
    emit('sistemaSelected', { sistema, regionId: props.regionId })
    closeMenu()
    return
  }

  selectedSistema.value = sistema
  isLoading.value = true
  
  try {
    tecnicas.value = await taxonomyService.getTecnicasBySistema(sistema.id)
    selectedIndex.value = 0
    currentView.value = 'tecnicas'
  } catch (error) {
    console.error('Error cargando técnicas:', error)
    tecnicas.value = []
  } finally {
    isLoading.value = false
  }
}

const selectTecnica = (tecnica) => {
  emit('tecnicaSelected', {
    tecnica,
    sistema: selectedSistema.value,
    regionId: props.regionId
  })
  closeMenu()
}

const goBackToSistemas = () => {
  currentView.value = 'sistemas'
  selectedIndex.value = sistemas.value.findIndex(s => s.id === selectedSistema.value?.id)
  selectedSistema.value = null
}

const closeMenu = () => {
  emit('close')
  resetMenu()
}

const resetMenu = () => {
  sistemas.value = []
  tecnicas.value = []
  selectedSistema.value = null
  selectedIndex.value = 0
  currentView.value = 'sistemas'
  isLoading.value = false
  hasError.value = false
}

const retryLoad = () => {
  loadSistemas()
}

// Navegación por teclado
const handleKeydown = (event) => {
  switch (event.key) {
    case 'Escape':
      event.preventDefault()
      closeMenu()
      break
      
    case 'ArrowUp':
      event.preventDefault()
      navigateUp()
      break
      
    case 'ArrowDown':
      event.preventDefault()
      navigateDown()
      break
      
    case 'Enter':
      event.preventDefault()
      handleEnter()
      break
      
    case 'Backspace':
      if (currentView.value === 'tecnicas') {
        event.preventDefault()
        goBackToSistemas()
      }
      break
  }
}

const navigateUp = () => {
  const items = currentView.value === 'sistemas' ? sistemas.value : tecnicas.value
  if (items.length === 0) return
  
  selectedIndex.value = selectedIndex.value > 0 ? selectedIndex.value - 1 : items.length - 1
}

const navigateDown = () => {
  const items = currentView.value === 'sistemas' ? sistemas.value : tecnicas.value
  if (items.length === 0) return
  
  selectedIndex.value = selectedIndex.value < items.length - 1 ? selectedIndex.value + 1 : 0
}

const handleEnter = () => {
  const items = currentView.value === 'sistemas' ? sistemas.value : tecnicas.value
  if (items.length === 0) return
  
  if (currentView.value === 'sistemas') {
    selectSistema(items[selectedIndex.value])
  } else {
    selectTecnica(items[selectedIndex.value])
  }
}

// Focus management
const focusMenu = async () => {
  await nextTick()
  if (menuElement.value) {
    menuElement.value.focus()
  }
}

// Watchers y lifecycle
onMounted(() => {
  if (props.isVisible) {
    loadSistemas()
    focusMenu()
  }
})

// Expose methods para el componente padre
defineExpose({
  focusMenu
})
</script>

<style scoped>
.region-context-menu {
  position: fixed;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  max-width: 400px;
  max-height: 500px;
  display: flex;
  flex-direction: column;
  animation: menuAppear 0.2s ease-out;
  outline: none;
}

.region-context-menu.menu-panel {
  width: 350px;
  height: calc(100vh - 40px);
}

@keyframes menuAppear {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(-10px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f8f9fa;
  border-radius: 8px 8px 0 0;
}

.menu-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
}

.close-btn {
  margin-left: auto;
}

.menu-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
  color: #666;
}

.menu-state p {
  margin: 12px 0 0 0;
  font-size: 0.9rem;
}

.view-header {
  padding: 12px 16px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
}

.view-navigation {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.view-title {
  font-weight: 600;
  color: #333;
  font-size: 1rem;
}

.view-subtitle {
  font-size: 0.8rem;
  color: #666;
}

.sistemas-list,
.tecnicas-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.sistema-item,
.tecnica-item {
  padding: 12px;
  border-radius: 6px;
  margin-bottom: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 2px solid transparent;
}

.sistema-item:hover,
.tecnica-item:hover {
  background: #f8f9fa;
}

.sistema-item-selected,
.tecnica-item-selected {
  background: #e3f2fd;
  border-color: #2196f3;
}

.sistema-content,
.tecnica-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.sistema-icon,
.tecnica-icon {
  margin-top: 2px;
  flex-shrink: 0;
}

.sistema-info,
.tecnica-info {
  flex: 1;
  min-width: 0;
}

.sistema-name,
.tecnica-name {
  font-weight: 600;
  color: #333;
  margin-bottom: 2px;
}

.sistema-description,
.tecnica-description {
  font-size: 0.8rem;
  color: #666;
  margin-bottom: 4px;
  line-height: 1.3;
}

.sistema-meta {
  font-size: 0.75rem;
  color: #888;
}

.sistema-arrow {
  margin-left: auto;
  color: #999;
}

.sistema-item-has-techniques .sistema-name {
  color: #1976d2;
}

.menu-footer {
  padding: 8px 16px;
  background: #f8f9fa;
  border-radius: 0 0 8px 8px;
}

.keyboard-hints {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666;
}

/* Responsive */
@media (max-width: 768px) {
  .region-context-menu.menu-anchored {
    position: fixed;
    left: 10px !important;
    right: 10px;
    top: auto !important;
    bottom: 20px;
    max-width: none;
    width: calc(100vw - 20px);
  }
  
  .region-context-menu.menu-panel {
    width: calc(100vw - 40px);
    height: calc(100vh - 40px);
  }
}

/* Scrollbar personalizado */
.sistemas-list::-webkit-scrollbar,
.tecnicas-list::-webkit-scrollbar {
  width: 6px;
}

.sistemas-list::-webkit-scrollbar-track,
.tecnicas-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.sistemas-list::-webkit-scrollbar-thumb,
.tecnicas-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.sistemas-list::-webkit-scrollbar-thumb:hover,
.tecnicas-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>