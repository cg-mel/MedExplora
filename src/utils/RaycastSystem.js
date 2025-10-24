import * as THREE from 'three'

export class RaycastSystem {
  constructor(camera, canvas, scene) {
    this.camera = camera
    this.canvas = canvas
    this.scene = scene
    this.raycaster = new THREE.Raycaster()
    
    // Configuración
    this.config = {
      devicePixelRatio: window.devicePixelRatio || 1,
      hoverThrottle: 50,
      selectDebounce: 100
    }
    
    // Estado
    this.state = {
      hoveredRegion: null,
      selectedRegion: null,
      pickableObjects: []
    }
    
    // Control de eventos
    this.eventTimers = {
      hover: null,
      select: null
    }
    
    // Sistema simple de eventos
    this.listeners = {}
    
    this.init()
  }
  
  init() {
    this.setupEventListeners()
    this.collectPickableObjects()
  }
  
  setupEventListeners() {
    // Mouse events
    this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this))
    this.canvas.addEventListener('click', this.onClick.bind(this))
    
    // Touch events
    this.canvas.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false })
    this.canvas.addEventListener('touchend', this.onTouchEnd.bind(this))
    
    // Prevenir selección de texto
    this.canvas.style.userSelect = 'none'
    this.canvas.style.webkitUserSelect = 'none'
  }
  
  collectPickableObjects() {
    this.state.pickableObjects = []
    
    this.scene.traverse((object) => {
      if (object.isMesh && object.name && object.name !== '') {
        // Mapear mesh a regionId
        const regionId = this.mapMeshToRegionId(object)
        
        if (regionId) {
          object.userData.regionId = regionId
          this.state.pickableObjects.push(object)
          
          console.log(`Objeto pickeable: ${object.name} -> ${regionId}`)
        }
      }
    })
    
    console.log(`Total objetos pickeables: ${this.state.pickableObjects.length}`)
  }
  
  mapMeshToRegionId(mesh) {
    // Mapeo de nombres de malla a IDs de región estandarizados
    const regionMap = {
      'head': 'head',
      'torso': 'torso',
      'arms': 'arms',
      'legs': 'legs',
    }
    
    return regionMap[mesh.name] || mesh.name
  }
  
  getMousePosition(event, isTouch = false) {
    const rect = this.canvas.getBoundingClientRect()
    
    let clientX, clientY
    if (isTouch) {
      clientX = event.touches[0].clientX
      clientY = event.touches[0].clientY
    } else {
      clientX = event.clientX
      clientY = event.clientY
    }
    
    // Calcular posición normalizada considerando devicePixelRatio
    const x = ((clientX - rect.left) / rect.width) * 2 - 1
    const y = -((clientY - rect.top) / rect.height) * 2 + 1
    
    return { x, y, clientX, clientY }
  }
  
  castRay(mouseX, mouseY) {
    // Actualizar raycaster con posición del mouse
    this.raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), this.camera)
    
    // Realizar intersección
    const intersects = this.raycaster.intersectObjects(this.state.pickableObjects, true)
    
    return intersects.length > 0 ? intersects[0] : null
  }
  
  onMouseMove(event) {
    const mousePos = this.getMousePosition(event)
    this.handleHover(mousePos.x, mousePos.y, event)
  }
  
  onTouchStart(event) {
    event.preventDefault()
    const mousePos = this.getMousePosition(event, true)
    this.handleHover(mousePos.x, mousePos.y, event)
  }
  
  onTouchEnd(event) {
    const mousePos = this.getMousePosition(event, true)
    this.handleSelect(mousePos.x, mousePos.y, event, true)
  }
  
  onClick(event) {
    const mousePos = this.getMousePosition(event)
    this.handleSelect(mousePos.x, mousePos.y, event, false)
  }
  
  handleHover(mouseX, mouseY, originalEvent) {
    // Throttling para hover
    if (this.eventTimers.hover) {
      return
    }
    
    this.eventTimers.hover = setTimeout(() => {
      const intersect = this.castRay(mouseX, mouseY)
      const regionId = intersect?.object.userData.regionId || null
      
      if (regionId !== this.state.hoveredRegion) {
        this.state.hoveredRegion = regionId
        
        this.dispatchEvent('regionHovered', {
          regionId: regionId,
          intersect: intersect,
          originalEvent: originalEvent
        })
        
        console.log('Region hovered:', regionId)
      }
      
      this.eventTimers.hover = null
    }, this.config.hoverThrottle)
  }
  
  handleSelect(mouseX, mouseY, originalEvent, isTouch = false) {
    // Debouncing para selección
    if (this.eventTimers.select) {
      clearTimeout(this.eventTimers.select)
    }
    
    this.eventTimers.select = setTimeout(() => {
      const intersect = this.castRay(mouseX, mouseY)
      const regionId = intersect?.object.userData.regionId || null
      
      if (regionId) {
        this.state.selectedRegion = regionId
        
        this.dispatchEvent('regionSelected', {
          regionId: regionId,
          intersect: intersect,
          isTouch: isTouch,
          originalEvent: originalEvent
        })
        
        console.log('Region selected:', regionId, 'Touch:', isTouch)
      }
      
      this.eventTimers.select = null
    }, this.config.selectDebounce)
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
  
  dispatchEvent(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        callback(data)
      })
    }
  }
  
  // Método para testing E2E
  simulateRegionSelection(regionId) {
    this.state.selectedRegion = regionId
    
    this.dispatchEvent('regionSelected', {
      regionId: regionId,
      intersect: null,
      isTouch: false,
      originalEvent: null
    })
  }
  
  // Método para obtener información de debugging
  getDebugInfo() {
    return {
      pickableObjects: this.state.pickableObjects.map(obj => ({
        name: obj.name,
        regionId: obj.userData.regionId,
        position: obj.position.toArray()
      })),
      hoveredRegion: this.state.hoveredRegion,
      selectedRegion: this.state.selectedRegion
    }
  }
  
  dispose() {
    // Limpiar event listeners
    this.canvas.removeEventListener('mousemove', this.onMouseMove)
    this.canvas.removeEventListener('click', this.onClick)
    this.canvas.removeEventListener('touchstart', this.onTouchStart)
    this.canvas.removeEventListener('touchend', this.onTouchEnd)
    
    // Limpiar timers
    if (this.eventTimers.hover) clearTimeout(this.eventTimers.hover)
    if (this.eventTimers.select) clearTimeout(this.eventTimers.select)
  }
}