<template>
  <div class="breadcrumbs-container" v-if="showBreadcrumbs">
    <nav class="breadcrumbs" aria-label="Ruta de navegación">
      <ol class="breadcrumbs-list">

        <!-- Región -->
        <li class="breadcrumb-item" v-if="currentState.region">
          <button 
            @click="goToRegion"
            class="breadcrumb-link"
            :class="{ 'breadcrumb-active': !currentState.sistema }"
            :aria-label="`Volver a región ${currentState.region}`"
          >
            <v-icon small class="breadcrumb-icon">mdi-human</v-icon>
            <span>{{ formatRegionName(currentState.region) }}</span>
          </button>
          <span class="breadcrumb-separator" v-if="currentState.sistema">/</span>
        </li>

        <!-- Sistema -->
        <li class="breadcrumb-item" v-if="currentState.sistema">
          <button 
            @click="goToSistema"
            class="breadcrumb-link"
            :class="{ 'breadcrumb-active': !currentState.tecnica }"
            :aria-label="`Volver a sistema ${currentState.sistema.displayName}`"
          >
            <v-icon small class="breadcrumb-icon">mdi-cog</v-icon>
            <span>{{ currentState.sistema.displayName }}</span>
          </button>
          <span class="breadcrumb-separator" v-if="currentState.tecnica">/</span>
        </li>

        <!-- Técnica -->
        <li class="breadcrumb-item" v-if="currentState.tecnica">
          <span class="breadcrumb-current" aria-current="page">
            <v-icon small class="breadcrumb-icon">mdi-stethoscope</v-icon>
            <span>{{ currentState.tecnica.displayName }}</span>
          </span>
        </li>
      </ol>
    </nav>

    <!-- Estado de carga -->
    <div v-if="currentState.isLoading" class="breadcrumbs-loading">
      <v-progress-circular indeterminate size="16" width="2"></v-progress-circular>
      <span class="loading-text">Cargando...</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { navigationFlowService } from '../services/NavigationFlowService.js'

// Estado
const currentState = ref(navigationFlowService.getCurrentState())

// Computed
const showBreadcrumbs = computed(() => {
  return currentState.value.region !== null
})

// Métodos
const formatRegionName = (regionId) => {
  const names = {
    'head': 'Cabeza',
    'torso': 'Tórax',
    'abdomen': 'Abdomen',
    'extremidades_superiores': 'Extremidades Superiores',
    'extremidades_inferiores': 'Extremidades Inferiores'
  }
  return names[regionId] || regionId
}

const goToRoot = () => {
  navigationFlowService.resetFlow()
  updateBreadcrumbState()
}

const goToRegion = () => {
  if (currentState.value.region) {
    // Mantener solo la región, limpiar sistema y técnica
    navigationFlowService.handleRegionSelected(currentState.value.region)
    updateBreadcrumbState()
  }
}

const goToSistema = () => {
  if (currentState.value.sistema && currentState.value.region) {
    // Mantener región y sistema, limpiar técnica
    navigationFlowService.handleSistemaSelected(
      currentState.value.sistema, 
      currentState.value.region
    )
    updateBreadcrumbState()
  }
}

const updateBreadcrumbState = () => {
  currentState.value = navigationFlowService.getCurrentState()
}

// Suscripción a cambios de estado
let unsubscribe = null

onMounted(() => {
  console.log('🍞 Breadcrumbs montados')
  
  // Suscribirse a cambios de estado
  unsubscribe = navigationFlowService.onRegionSelected(() => {
    updateBreadcrumbState()
  })
  
  navigationFlowService.onSystemSelected(() => {
    updateBreadcrumbState()
  })
  
  navigationFlowService.onTechSelected(() => {
    updateBreadcrumbState()
  })
})

onUnmounted(() => {
  if (unsubscribe) {
    unsubscribe()
  }
  console.log('🍞 Breadcrumbs desmontados')
})
</script>

<style scoped>
.breadcrumbs-container {
  position: fixed;
  top: 70px;
  left: 20px;
  z-index: 90;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  padding: 8px 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);
  border: 1px solid #e0e0e0;
}

.breadcrumbs-list {
  display: flex;
  align-items: center;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 4px;
}

.breadcrumb-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.breadcrumb-link {
  display: flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #666;
  text-decoration: none;
  font-size: 0.9rem;
}

.breadcrumb-link:hover {
  background: #f0f0f0;
  color: #333;
}

.breadcrumb-link.breadcrumb-active {
  color: #1976d2;
  font-weight: 500;
}

.breadcrumb-current {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  color: #333;
  font-weight: 600;
  font-size: 0.9rem;
}

.breadcrumb-icon {
  opacity: 0.7;
}

.breadcrumb-separator {
  color: #999;
  margin: 0 2px;
  user-select: none;
}

.breadcrumbs-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  padding: 4px 8px;
  color: #666;
  font-size: 0.8rem;
}

.loading-text {
  font-style: italic;
}

/* Responsive */
@media (max-width: 768px) {
  .breadcrumbs-container {
    top: 60px;
    left: 10px;
    right: 10px;
    max-width: calc(100vw - 20px);
  }
  
  .breadcrumbs-list {
    flex-wrap: wrap;
  }
  
  .breadcrumb-link,
  .breadcrumb-current {
    font-size: 0.8rem;
    padding: 3px 6px;
  }
}

/* Animaciones */
.breadcrumb-link {
  transition: all 0.2s ease;
}

.breadcrumb-link:active {
  transform: scale(0.95);
}
</style>