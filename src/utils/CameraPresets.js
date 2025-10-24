import * as THREE from 'three'

export class CameraPresets {
  constructor(cameraControls) {
    this.cameraControls = cameraControls
    this.presets = new Map()
    this.history = []
    this.historyIndex = -1
    this.maxHistorySize = 5
    
    this.initPresets()
    this.setupURLSync()
  }
  
  initPresets() {
    // Presets predefinidos para las regiones principales
    this.presets.set('full_body', {
      name: 'full_body',
      label: 'Cuerpo Completo',
      position: new THREE.Vector3(0, 0, 1.5),
      target: new THREE.Vector3(0, 0, 0),
      fov: 75,
      description: 'Vista completa del cuerpo humano'
    })
    
    this.presets.set('head', {
      name: 'head',
      label: 'Cabeza',
      position: new THREE.Vector3(0, 0.87, 1.0),
      target: new THREE.Vector3(0, 0.87, 0),
      fov: 20,
      description: 'Vista enfocada en la cabeza'
    })
    
    this.presets.set('torso', {
      name: 'torso',
      label: 'Tórax',
      position: new THREE.Vector3(0, 0.7, 2.0),
      target: new THREE.Vector3(0, 0.6, 0),
      fov: 10,
      description: 'Vista del tórax y abdomen'
    })
    
    this.presets.set('abdomen', {
      name: 'abdomen',
      label: 'Abdomen',
      position: new THREE.Vector3(0, 0.3, 2.0),
      target: new THREE.Vector3(0, 0.26, 0),
      fov: 13,
      description: 'Vista del abdomen'
    })
    
    this.presets.set('extremities', {
      name: 'extremities',
      label: 'Extremidades',
      position: new THREE.Vector3(0, -0.1, 2.0),
      target: new THREE.Vector3(0, -0.15, 0),
      fov: 47,
      description: 'Vista de extremidades superiores'
    })
    
    this.presets.set('arms', {
      name: 'arms',
      label: 'Brazos',
      position: new THREE.Vector3(0, 0.35, 2.0),
      target: new THREE.Vector3(0, 0.3, 0),
      fov: 22,
      description: 'Vista de los brazos'
    })
    
    this.presets.set('legs', {
      name: 'legs',
      label: 'Piernas',
      position: new THREE.Vector3(0, -0.4, 2.0),
      target: new THREE.Vector3(0, -0.45, 0),
      fov: 32,
      description: 'Vista de las piernas'
    })
    
    console.log('✅ Presets de cámara inicializados:', this.presets.size)
  }
  
  async applyPreset(presetName, duration = 1000) {
    const preset = this.presets.get(presetName)
    if (!preset) {
      console.warn(`❌ Preset no encontrado: ${presetName}`)
      return false
    }
    
    // Guardar estado actual en el historial
    this.saveToHistory()
    
    // Aplicar transición suave
    await this.animateToPreset(preset, duration)
    
    // Sincronizar URL
    this.updateURL(presetName)
    
    console.log(`🎯 Preset aplicado: ${preset.label}`)
    return true
  }
  
  async animateToPreset(preset, duration) {
    const startState = {
      position: this.cameraControls.camera.position.clone(),
      target: this.cameraControls.state.target.clone(),
      fov: this.cameraControls.camera.fov
    }
    
    const startTime = performance.now()
    
    return new Promise((resolve) => {
      const animate = () => {
        const elapsed = performance.now() - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        
        // Interpolar posición
        const newPosition = new THREE.Vector3()
        newPosition.lerpVectors(startState.position, preset.position, eased)
        
        // Interpolar target
        const newTarget = new THREE.Vector3()
        newTarget.lerpVectors(startState.target, preset.target, eased)
        
        // Interpolar FOV
        const newFov = startState.fov + (preset.fov - startState.fov) * eased
        
        // Aplicar al control de cámara
        this.cameraControls.camera.position.copy(newPosition)
        this.cameraControls.state.target.copy(newTarget)
        this.cameraControls.camera.fov = newFov
        this.cameraControls.camera.lookAt(newTarget)
        this.cameraControls.camera.updateProjectionMatrix()
        
        // Actualizar estado interno del control
        this.cameraControls.updateCameraStateFromPosition()
        
        if (progress < 1) {
          requestAnimationFrame(animate)
        } else {
          resolve()
        }
      }
      
      animate()
    })
  }
  
  saveToHistory() {
    const currentState = {
      position: this.cameraControls.camera.position.clone(),
      target: this.cameraControls.state.target.clone(),
      fov: this.cameraControls.camera.fov,
      timestamp: Date.now()
    }
    
    // Eliminar estados futuros si estamos en medio del historial
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1)
    }
    
    // Agregar nuevo estado
    this.history.push(currentState)
    
    // Limitar tamaño del historial
    if (this.history.length > this.maxHistorySize) {
      this.history.shift()
    }
    
    this.historyIndex = this.history.length - 1
    
    console.log(`📚 Historial guardado (${this.history.length}/${this.maxHistorySize})`)
  }
  
  async goBack() {
    if (this.historyIndex <= 0) {
      console.warn('❌ No hay más estados anteriores en el historial')
      return false
    }
    
    this.historyIndex--
    const previousState = this.history[this.historyIndex]
    
    await this.animateToState(previousState, 800)
    console.log('↩️ Navegando al estado anterior')
    
    return true
  }
  
  async goForward() {
    if (this.historyIndex >= this.history.length - 1) {
      console.warn('❌ No hay más estados siguientes en el historial')
      return false
    }
    
    this.historyIndex++
    const nextState = this.history[this.historyIndex]
    
    await this.animateToState(nextState, 800)
    console.log('↪️ Navegando al estado siguiente')
    
    return true
  }
  
  async animateToState(state, duration) {
    const startState = {
      position: this.cameraControls.camera.position.clone(),
      target: this.cameraControls.state.target.clone(),
      fov: this.cameraControls.camera.fov
    }
    
    const startTime = performance.now()
    
    return new Promise((resolve) => {
      const animate = () => {
        const elapsed = performance.now() - startTime
        const progress = Math.min(elapsed / duration, 1)
        
        const eased = 1 - Math.pow(1 - progress, 3)
        
        const newPosition = new THREE.Vector3()
        newPosition.lerpVectors(startState.position, state.position, eased)
        
        const newTarget = new THREE.Vector3()
        newTarget.lerpVectors(startState.target, state.target, eased)
        
        const newFov = startState.fov + (state.fov - startState.fov) * eased
        
        this.cameraControls.camera.position.copy(newPosition)
        this.cameraControls.state.target.copy(newTarget)
        this.cameraControls.camera.fov = newFov
        this.cameraControls.camera.lookAt(newTarget)
        this.cameraControls.camera.updateProjectionMatrix()
        
        this.cameraControls.updateCameraStateFromPosition()
        
        if (progress < 1) {
          requestAnimationFrame(animate)
        } else {
          resolve()
        }
      }
      
      animate()
    })
  }
  
  updateCameraStateFromPosition() {
    // Helper para actualizar el estado interno del control de cámara
    const position = this.cameraControls.camera.position.clone()
    const target = this.cameraControls.state.target.clone()
    
    const direction = new THREE.Vector3().subVectors(position, target).normalize()
    const spherical = new THREE.Spherical().setFromVector3(direction)
    
    this.cameraControls.state.azimuth = spherical.theta
    this.cameraControls.state.polar = spherical.phi
    this.cameraControls.state.distance = position.distanceTo(target)
  }
  
  setupURLSync() {
    // Cargar preset desde URL al inicializar
    this.loadFromURL()
    
    // Escuchar cambios en la URL
    window.addEventListener('popstate', () => {
      this.loadFromURL()
    })
  }
  
  updateURL(presetName) {
    const url = new URL(window.location)
    
    if (presetName === 'full_body') {
      url.searchParams.delete('view')
    } else {
      url.searchParams.set('view', presetName)
    }
    
    window.history.pushState({}, '', url)
    console.log(`🔗 URL actualizada: ${url.toString()}`)
  }
  
  loadFromURL() {
    const urlParams = new URLSearchParams(window.location.search)
    const viewParam = urlParams.get('view')
    
    if (viewParam && this.presets.has(viewParam)) {
      this.applyPreset(viewParam, 0) // Transición inmediata para carga inicial
    } else {
      this.applyPreset('full_body', 0)
    }
  }
  
  createCustomPreset(name, label, position, target, fov = 75) {
    const preset = {
      name,
      label,
      position: position.clone(),
      target: target.clone(),
      fov,
      description: 'Preset personalizado',
      custom: true
    }
    
    this.presets.set(name, preset)
    console.log(`💾 Preset personalizado guardado: ${label}`)
    
    return preset
  }
  
  getAvailablePresets() {
    return Array.from(this.presets.values()).map(preset => ({
      name: preset.name,
      label: preset.label,
      description: preset.description
    }))
  }
  
  getCurrentPreset() {
    const currentPosition = this.cameraControls.camera.position
    const currentTarget = this.cameraControls.state.target
    
    // Encontrar el preset más cercano
    let closestPreset = null
    let minDistance = Infinity
    
    for (const preset of this.presets.values()) {
      const positionDistance = currentPosition.distanceTo(preset.position)
      const targetDistance = currentTarget.distanceTo(preset.target)
      const totalDistance = positionDistance + targetDistance
      
      if (totalDistance < minDistance) {
        minDistance = totalDistance
        closestPreset = preset
      }
    }
    
    return closestPreset
  }
  
  canGoBack() {
    return this.historyIndex > 0
  }
  
  canGoForward() {
    return this.historyIndex < this.history.length - 1
  }
  
  dispose() {
    this.history = []
    this.historyIndex = -1
  }
}