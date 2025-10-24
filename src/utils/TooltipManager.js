export class TooltipManager {
  constructor() {
    this.tooltip = null
    this.currentRegion = null
    this.isVisible = false
    
    this.config = {
      offsetX: 15,
      offsetY: -15,
      showDelay: 300,
      hideDelay: 100,
      maxWidth: 200
    }
    
    this.init()
  }
  
  init() {
    this.createTooltipElement()
    this.setupEventListeners()
    console.log('✅ TooltipManager inicializado')
  }
  
  createTooltipElement() {
    // Crear elemento tooltip
    this.tooltip = document.createElement('div')
    this.tooltip.className = 'region-tooltip-manager'
    this.tooltip.setAttribute('role', 'tooltip')
    this.tooltip.setAttribute('aria-live', 'polite')
    
    // Estilos base
    Object.assign(this.tooltip.style, {
      position: 'fixed',
      background: 'rgba(0, 0, 0, 0.9)',
      color: 'white',
      padding: '8px 12px',
      borderRadius: '6px',
      fontSize: '14px',
      fontWeight: '500',
      pointerEvents: 'none',
      zIndex: '10000',
      maxWidth: `${this.config.maxWidth}px`,
      whiteSpace: 'nowrap',
      opacity: '0',
      transition: 'opacity 0.15s ease, transform 0.15s ease',
      transform: 'translateY(-10px)',
      border: '2px solid #00ff00'
    })
    
    // Flecha del tooltip
    const arrow = document.createElement('div')
    arrow.style.cssText = `
      position: absolute;
      top: 100%;
      left: 10px;
      border-width: 6px;
      border-style: solid;
      border-color: rgba(0, 0, 0, 0.9) transparent transparent transparent;
    `
    
    this.tooltip.appendChild(arrow)
    document.body.appendChild(this.tooltip)
  }
  
  setupEventListeners() {
    // Ocultar tooltip con ESC
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.isVisible) {
        this.hide()
      }
    })
    
    // Ocultar tooltip al hacer clic fuera
    document.addEventListener('click', (event) => {
      if (this.isVisible && !event.target.closest('.region-tooltip-manager')) {
        this.hide()
      }
    })
  }
  
  show(regionName, x, y) {
    if (this.currentRegion === regionName && this.isVisible) return
    
    this.currentRegion = regionName
    this.isVisible = true
    
    // Actualizar contenido
    this.tooltip.textContent = this.formatRegionName(regionName)
    this.tooltip.setAttribute('aria-label', `Región: ${this.formatRegionName(regionName)}`)
    
    // Posicionar
    this.positionTooltip(x, y)
    
    // Mostrar con animación
    clearTimeout(this.showTimeout)
    this.showTimeout = setTimeout(() => {
      this.tooltip.style.opacity = '1'
      this.tooltip.style.transform = 'translateY(0)'
      
      // Anunciar para lectores de pantalla
      this.announceToScreenReader(`Región seleccionada: ${this.formatRegionName(regionName)}`)
    }, this.config.showDelay)
  }
  
  hide() {
    if (!this.isVisible) return
    
    clearTimeout(this.showTimeout)
    clearTimeout(this.hideTimeout)
    
    this.hideTimeout = setTimeout(() => {
      this.tooltip.style.opacity = '0'
      this.tooltip.style.transform = 'translateY(-10px)'
      
      setTimeout(() => {
        this.isVisible = false
        this.currentRegion = null
      }, 150)
    }, this.config.hideDelay)
  }
  
  positionTooltip(x, y) {
    const rect = this.tooltip.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    
    let posX = x + this.config.offsetX
    let posY = y + this.config.offsetY
    
    // Ajustar para que no salga del viewport
    if (posX + rect.width > viewportWidth) {
      posX = x - rect.width - this.config.offsetX
    }
    
    if (posY - rect.height < 0) {
      posY = y + Math.abs(this.config.offsetY)
    }
    
    this.tooltip.style.left = `${posX}px`
    this.tooltip.style.top = `${posY}px`
  }
  
  formatRegionName(regionName) {
    const regionNames = {
      'head': 'Cabeza',
      'torso': 'Tórax',
      'arms': 'Brazos',
      'legs': 'Piernas',
    }
    
    return regionNames[regionName] || regionName
  }
  
  announceToScreenReader(message) {
    // Crear elemento para anuncios de screen reader
    let announcer = document.getElementById('screen-reader-announcer')
    if (!announcer) {
      announcer = document.createElement('div')
      announcer.id = 'screen-reader-announcer'
      announcer.setAttribute('aria-live', 'assertive')
      announcer.setAttribute('aria-atomic', 'true')
      announcer.style.cssText = `
        position: absolute;
        left: -10000px;
        width: 1px;
        height: 1px;
        overflow: hidden;
      `
      document.body.appendChild(announcer)
    }
    
    announcer.textContent = message
  }
  
  updatePosition(x, y) {
    if (this.isVisible) {
      this.positionTooltip(x, y)
    }
  }
  
  dispose() {
    this.hide()
    if (this.tooltip && this.tooltip.parentNode) {
      this.tooltip.parentNode.removeChild(this.tooltip)
    }
    clearTimeout(this.showTimeout)
    clearTimeout(this.hideTimeout)
  }
}