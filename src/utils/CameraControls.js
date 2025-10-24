import * as THREE from 'three'

export class CameraControls {
  constructor(camera, canvas) {
    this.camera = camera
    this.canvas = canvas
    
    // Configuración de límites
    this.limits = {
      zoom: { min: 0.5, max: 3 },
      polar: { min: 0.1, max: Math.PI - 0.1 },
      azimuth: { min: -Infinity, max: Infinity },
      distance: { min: 3, max: 25 }
    }

    // DEFINIR EL ESTADO INICIAL FIJADO aquí
    this.initialState = {
      distance: 1.5,
      azimuth: 0,
      polar: Math.PI / 2,
      target: new THREE.Vector3(0, 0, 0),
      zoom: 1
    }
    
    // Estado actual - USANDO LOS VALORES DEL RESET
    this.state = { ...this.initialState }
    
    // Configuración de suavizado
    this.smoothing = {
      enabled: true,
      factor: 0.1,
      targetState: { ...this.state }
    }
    
    // Control de throttling para eventos
    this.eventThrottle = {
      lastEmit: 0,
      interval: 100
    }
    
    // Variables de interacción
    this.isDragging = false
    this.previousMouse = { x: 0, y: 0 }
    
    // Event dispatcher simple
    this.listeners = {}
    
    this.init()
  }

  init() {
    // PRIMERO actualizamos la cámara con el estado inicial
    this.updateCamera()
    
    // LUEGO guardamos el estado inicial real de la cámara (solo para referencia)
    this.cameraInitialState = {
      position: new THREE.Vector3().copy(this.camera.position),
      rotation: new THREE.Euler().copy(this.camera.rotation),
      zoom: this.camera.zoom
    }
    
    this.setupMouseControls()
    this.setupTouchControls()
    this.setupKeyboardControls()
  }
  
  setupMouseControls() {
    this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this))
    this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this))
    this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this))
    this.canvas.addEventListener('wheel', this.onWheel.bind(this), { passive: false })
    
    // Prevenir menu contextual
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  }
  
  setupTouchControls() {
    this.canvas.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false })
    this.canvas.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false })
    this.canvas.addEventListener('touchend', this.onTouchEnd.bind(this))
    
    this.touchState = {
      isPinching: false,
      initialDistance: 0,
      initialZoom: 1
    }
  }
  
  setupKeyboardControls() {
    document.addEventListener('keydown', this.onKeyDown.bind(this))
  }
  
  onMouseDown(event) {
    event.preventDefault()
    this.isDragging = true
    this.previousMouse.x = event.clientX
    this.previousMouse.y = event.clientY
    this.canvas.style.cursor = 'grabbing'
  }
  
  onMouseMove(event) {
    if (!this.isDragging) return
    
    const deltaX = event.clientX - this.previousMouse.x
    const deltaY = event.clientY - this.previousMouse.y
    
    this.previousMouse.x = event.clientX
    this.previousMouse.y = event.clientY
    
    // Sensibilidad ajustable
    const sensitivity = 0.01
    
    // Rotación orbital
    this.state.azimuth -= deltaX * sensitivity
    this.state.polar -= deltaY * sensitivity
    
    // Aplicar límites
    this.state.polar = Math.max(
      this.limits.polar.min,
      Math.min(this.limits.polar.max, this.state.polar)
    )
    
    this.updateCamera()
    this.emitCameraChanged()
  }
  
  onMouseUp() {
    this.isDragging = false
    this.canvas.style.cursor = 'grab'
  }
  
  onWheel(event) {
    event.preventDefault()
    
    const zoomSpeed = 0.001
    const zoomDelta = -event.deltaY * zoomSpeed

    if (this.smoothing.enabled) {
      this.smoothing.targetState.zoom = Math.max(
        this.limits.zoom.min,
        Math.min(this.limits.zoom.max, this.smoothing.targetState.zoom + zoomDelta)
      )
    } else {
      this.state.zoom = Math.max(
        this.limits.zoom.min,
        Math.min(this.limits.zoom.max, this.state.zoom + zoomDelta)
      )
    }
    
    this.updateCamera()
    this.emitCameraChanged()
  }
  
  onTouchStart(event) {
    if (event.touches.length === 1) {
      // Pan con un dedo
      this.isDragging = true
      this.previousMouse.x = event.touches[0].clientX
      this.previousMouse.y = event.touches[0].clientY
    } else if (event.touches.length === 2) {
      // Zoom con dos dedos
      this.touchState.isPinching = true
      this.touchState.initialDistance = this.getTouchDistance(event.touches)
      this.touchState.initialZoom = this.state.zoom
    }
  }
  
  onTouchMove(event) {
    event.preventDefault()
    
    if (this.isDragging && event.touches.length === 1) {
      const deltaX = event.touches[0].clientX - this.previousMouse.x
      const deltaY = event.touches[0].clientY - this.previousMouse.y
      
      this.previousMouse.x = event.touches[0].clientX
      this.previousMouse.y = event.touches[0].clientY
      
      const sensitivity = 0.02
      this.state.azimuth -= deltaX * sensitivity
      this.state.polar -= deltaY * sensitivity
      
      this.state.polar = Math.max(
        this.limits.polar.min,
        Math.min(this.limits.polar.max, this.state.polar)
      )
      
      this.updateCamera()
      this.emitCameraChanged()
    } else if (this.touchState.isPinching && event.touches.length === 2) {
      // Zoom con pinza
      const currentDistance = this.getTouchDistance(event.touches)
      const zoomDelta = (this.touchState.initialDistance - currentDistance) * 0.01
      
      this.state.zoom = Math.max(
        this.limits.zoom.min,
        Math.min(this.limits.zoom.max, this.touchState.initialZoom + zoomDelta)
      )
      
      this.updateCamera()
      this.emitCameraChanged()
    }
  }
  
  onTouchEnd(event) {
    this.isDragging = false
    this.touchState.isPinching = false
  }
  
  onKeyDown(event) {
    const key = event.key.toLowerCase()
    const step = 0.5
    
    switch(key) {
      case 'r':
        // Reset con tecla R
        event.preventDefault()
        this.reset()
        break
      default:
        return
    }
  }
  
  getTouchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX
    const dy = touches[0].clientY - touches[1].clientY
    return Math.sqrt(dx * dx + dy * dy)
  }
  
  updateCamera() {
    // Aplicar suavizado si está habilitado
    if (this.smoothing.enabled) {
      this.state.zoom += (this.smoothing.targetState.zoom - this.state.zoom) * this.smoothing.factor
      this.state.azimuth += (this.smoothing.targetState.azimuth - this.state.azimuth) * this.smoothing.factor
      this.state.polar += (this.smoothing.targetState.polar - this.state.polar) * this.smoothing.factor
    }
    
    // Calcular posición de la cámara basada en coordenadas esféricas
    const spherical = new THREE.Spherical()
    spherical.radius = this.state.distance / this.state.zoom
    spherical.phi = this.state.polar
    spherical.theta = this.state.azimuth
    
    const position = new THREE.Vector3()
    position.setFromSpherical(spherical)
    position.add(this.state.target)
    
    this.camera.position.copy(position)
    this.camera.lookAt(this.state.target)
    this.camera.zoom = this.state.zoom
    this.camera.updateProjectionMatrix()
  }
  
  syncStateFromCamera() {
    const position = this.camera.position.clone();
    const target = this.state.target.clone();
    
    const direction = new THREE.Vector3().subVectors(position, target);
    const spherical = new THREE.Spherical().setFromVector3(direction);
    
    this.state.azimuth = spherical.theta;
    this.state.polar = spherical.phi;
    this.state.distance = spherical.radius;
    this.state.zoom = this.camera.zoom;
    
    if (this.smoothing.enabled) {
      this.smoothing.targetState.azimuth = this.state.azimuth;
      this.smoothing.targetState.polar = this.state.polar;
      this.smoothing.targetState.distance = this.state.distance;
      this.smoothing.targetState.zoom = this.state.zoom;
    }
  }

  reset() {
    // Restaurar estado inicial
    this.state = {
      distance: 1.5,
      azimuth: 0,
      polar: Math.PI / 2,
      target: new THREE.Vector3(0, 0, 0),
      zoom: 1
    }

    if (this.smoothing.enabled) {
      this.smoothing.targetState = { ...this.state }
    }

    this.camera.fov = 75;
    this.camera.position.set(0, 0, 1.5);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    
    this.updateCamera()
    this.emitCameraChanged()
    
    console.log('Cámara resetada a posición inicial')
  }
  
  // Sistema simple de eventos
  addEventListener(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = []
    }
    this.listeners[event].push(callback)
  }
  
  removeEventListener(event, callback) {
    if (!this.listeners[event]) return
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback)
  }
  
  emitCameraChanged() {
    const now = Date.now()
    if (now - this.eventThrottle.lastEmit < this.eventThrottle.interval) {
      return
    }
    
    this.eventThrottle.lastEmit = now
    
    const cameraState = {
      position: this.camera.position.clone(),
      rotation: this.camera.rotation.clone(),
      zoom: this.camera.zoom,
      target: this.state.target.clone(),
      azimuth: this.state.azimuth,
      polar: this.state.polar,
      timeStamp: now
    }
    
    // Disparar evento
    if (this.listeners['cameraChanged']) {
      this.listeners['cameraChanged'].forEach(callback => {
        callback({ state: cameraState })
      })
    }
    
    console.log('Camera changed:', cameraState)
  }
  
  dispose() {
    // Limpiar event listeners
    this.canvas.removeEventListener('mousedown', this.onMouseDown)
    this.canvas.removeEventListener('mousemove', this.onMouseMove)
    this.canvas.removeEventListener('mouseup', this.onMouseUp)
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.canvas.removeEventListener('touchstart', this.onTouchStart)
    this.canvas.removeEventListener('touchmove', this.onTouchMove)
    this.canvas.removeEventListener('touchend', this.onTouchEnd)
    document.removeEventListener('keydown', this.onKeyDown)
  }

  updateCameraStateFromPosition() {
    const position = this.camera.position.clone()
    const target = this.state.target.clone()
    
    const direction = new THREE.Vector3().subVectors(position, target).normalize()
    const spherical = new THREE.Spherical().setFromVector3(direction)
    
    this.state.azimuth = spherical.theta
    this.state.polar = spherical.phi
    this.state.distance = position.distanceTo(target)
    this.state.zoom = 1 // Reset zoom durante transiciones de preset
  }

  getCurrentState() {
    return {
      position: this.camera.position.clone(),
      target: this.state.target.clone(),
      fov: this.camera.fov,
      zoom: this.state.zoom
    }
  }
}