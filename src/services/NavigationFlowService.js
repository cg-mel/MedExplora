import { ref, watch } from 'vue'

export class NavigationFlowService {
  constructor() {
    // Estado del flujo de navegación
    this.state = ref({
      currentRegion: null,
      currentSistema: null,
      currentTecnica: null,
      isLoading: false,
      lastAction: null
    })
    
    // Control de throttling/debouncing
    this.pendingNavigation = null
    this.navigationTimeout = null
    this.throttleDelay = 300
    
    this.init()
  }

  init() {
    console.log('🔄 Frontend: Inicializando NavigationFlowService')
  }

  /**
   * Maneja la selección de región con throttling
   */
  async handleRegionSelected(regionId, event = null) {
    // Cancelar navegación pendiente
    if (this.navigationTimeout) {
      clearTimeout(this.navigationTimeout)
      this.pendingNavigation = null
    }

    // Aplicar throttling
    return new Promise((resolve) => {
      this.navigationTimeout = setTimeout(async () => {
        try {
          this.state.value.isLoading = true
          this.state.value.lastAction = 'region_selected'
          
          console.log(`🎯 Navegación: Región seleccionada -> ${regionId}`)
          
          // Actualizar estado
          this.state.value.currentRegion = regionId
          this.state.value.currentSistema = null
          this.state.value.currentTecnica = null
          
          // Emitir evento (simulado para integración)
          this.emitRegionSelected(regionId, event)
          
          resolve(regionId)
          
        } catch (error) {
          console.error('❌ Error en navegación de región:', error)
          this.state.value.isLoading = false
          resolve(null)
        }
      }, this.throttleDelay)
    })
  }

  /**
   * Maneja la selección de sistema
   */
  async handleSistemaSelected(sistema, regionId) {
    // Cancelar cualquier carga pendiente
    this.cancelPendingOperations()
    
    try {
      this.state.value.isLoading = true
      this.state.value.lastAction = 'system_selected'
      
      console.log(`🎯 Navegación: Sistema seleccionado -> ${sistema.displayName} (${regionId})`)
      
      // Validar que la región coincida
      if (this.state.value.currentRegion !== regionId) {
        console.warn('⚠️ Región no coincide, actualizando...')
        this.state.value.currentRegion = regionId
      }
      
      // Actualizar estado
      this.state.value.currentSistema = sistema
      this.state.value.currentTecnica = null
      
      // Emitir evento
      this.emitSistemaSelected(sistema, regionId)
      
      this.state.value.isLoading = false
      return sistema
      
    } catch (error) {
      console.error('❌ Error en navegación de sistema:', error)
      this.state.value.isLoading = false
      return null
    }
  }

  /**
   * Maneja la selección de técnica
   */
  async handleTecnicaSelected(tecnica, sistema, regionId) {
    this.cancelPendingOperations()
    
    try {
      this.state.value.isLoading = true
      this.state.value.lastAction = 'tech_selected'
      
      console.log(`🎯 Navegación: Técnica seleccionada -> ${tecnica.displayName} (${sistema.displayName} - ${regionId})`)
      
      // Validar consistencia
      if (this.state.value.currentRegion !== regionId) {
        this.state.value.currentRegion = regionId
      }
      if (this.state.value.currentSistema?.id !== sistema.id) {
        this.state.value.currentSistema = sistema
      }
      
      // Actualizar estado
      this.state.value.currentTecnica = tecnica
      
      // Emitir evento
      this.emitTecnicaSelected(tecnica, sistema, regionId)
      
      this.state.value.isLoading = false
      return tecnica
      
    } catch (error) {
      console.error('❌ Error en navegación de técnica:', error)
      this.state.value.isLoading = false
      return null
    }
  }

  /**
   * Cancela operaciones pendientes
   */
  cancelPendingOperations() {
    if (this.navigationTimeout) {
      clearTimeout(this.navigationTimeout)
      this.navigationTimeout = null
    }
    this.pendingNavigation = null
    
    // Solo resetear loading si no hay otra operación en curso
    if (!this.state.value.isLoading) {
      this.state.value.isLoading = false
    }
  }

  /**
   * Emisores de eventos (para integración con otros componentes)
   */
  emitRegionSelected(regionId, event) {
    // Crear evento personalizado
    const customEvent = new CustomEvent('medexplora:regionSelected', {
      detail: {
        regionId,
        timestamp: Date.now(),
        source: event?.type || 'programmatic'
      }
    })
    window.dispatchEvent(customEvent)
    
    console.log(`📢 Evento emitido: regionSelected -> ${regionId}`)
  }

  emitSistemaSelected(sistema, regionId) {
    const customEvent = new CustomEvent('medexplora:systemSelected', {
      detail: {
        sistema,
        regionId,
        timestamp: Date.now()
      }
    })
    window.dispatchEvent(customEvent)
    
    console.log(`📢 Evento emitido: systemSelected -> ${sistema.displayName}`)
  }

  emitTecnicaSelected(tecnica, sistema, regionId) {
    const customEvent = new CustomEvent('medexplora:techSelected', {
      detail: {
        tecnica,
        sistema,
        regionId,
        timestamp: Date.now()
      }
    })
    window.dispatchEvent(customEvent)
    
    console.log(`📢 Evento emitido: techSelected -> ${tecnica.displayName}`)
  }

  /**
   * Suscripción a eventos del flujo
   */
  onRegionSelected(callback) {
    const handler = (event) => {
      callback(event.detail)
    }
    window.addEventListener('medexplora:regionSelected', handler)
    
    // Retornar función para limpiar
    return () => window.removeEventListener('medexplora:regionSelected', handler)
  }

  onSystemSelected(callback) {
    const handler = (event) => {
      callback(event.detail)
    }
    window.addEventListener('medexplora:systemSelected', handler)
    return () => window.removeEventListener('medexplora:systemSelected', handler)
  }

  onTechSelected(callback) {
    const handler = (event) => {
      callback(event.detail)
    }
    window.addEventListener('medexplora:techSelected', handler)
    return () => window.removeEventListener('medexplora:techSelected', handler)
  }

  /**
   * Obtener estado actual
   */
  getCurrentState() {
    return {
      region: this.state.value.currentRegion,
      sistema: this.state.value.currentSistema,
      tecnica: this.state.value.currentTecnica,
      isLoading: this.state.value.isLoading,
      lastAction: this.state.value.lastAction
    }
  }

  /**
   * Resetear flujo
   */
  resetFlow() {
    this.cancelPendingOperations()
    this.state.value.currentRegion = null
    this.state.value.currentSistema = null
    this.state.value.currentTecnica = null
    this.state.value.isLoading = false
    this.state.value.lastAction = 'reset'
    
    console.log('🔄 Flujo de navegación reseteado')
  }

  /**
   * Verificar si hay navegación en curso
   */
  isNavigating() {
    return this.state.value.isLoading || this.navigationTimeout !== null
  }
}

// Instancia singleton
export const navigationFlowService = new NavigationFlowService()