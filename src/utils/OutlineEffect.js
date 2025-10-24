import * as THREE from 'three'

export class OutlineEffect {
  constructor(renderer, scene, camera) {
    this.renderer = renderer
    this.scene = scene
    this.camera = camera
    this.selectedObject = null
    this.originalMaterials = new Map()
    
    // Configuración del outline
    this.config = {
      color: 0x00ff00,
      thickness: 0.01,
      opacity: 0.8,
      transitionDuration: 150
    }
    
    this.init()
  }
  
  init() {
    // Crear material de outline
    this.outlineMaterial = new THREE.MeshBasicMaterial({
      color: this.config.color,
      side: THREE.BackSide,
      transparent: true,
      opacity: this.config.opacity
    })
    
    console.log('✅ Sistema de outline inicializado')
  }
  
  selectObject(object) {
    if (this.selectedObject === object) return
    
    // Limpiar selección anterior
    this.deselectObject()
    
    if (!object || !object.isMesh) return
    
    this.selectedObject = object
    this.applyOutline(object)
    
    console.log('🎯 Objeto seleccionado con outline:', object.name)
  }
  
  applyOutline(object) {
    if (!object.geometry) return
    
    // Guardar material original
    this.originalMaterials.set(object, object.material)
    
    // Crear clon del objeto para el outline
    const outlineGeometry = object.geometry.clone()
    
    // Escalar ligeramente para el outline
    const scale = 1 + this.config.thickness
    outlineGeometry.scale(scale, scale, scale)
    
    const outlineMesh = new THREE.Mesh(outlineGeometry, this.outlineMaterial)
    outlineMesh.name = `${object.name}_outline`
    outlineMesh.position.copy(object.position)
    outlineMesh.rotation.copy(object.rotation)
    outlineMesh.scale.copy(object.scale)
    
    // Agregar al objeto original para que herede transformaciones
    object.add(outlineMesh)
    object.userData.outlineMesh = outlineMesh
    
    // Transición suave
    this.animateOutlineAppearance(outlineMesh)
  }
  
  animateOutlineAppearance(outlineMesh) {
    const startTime = performance.now()
    
    const animate = () => {
      const elapsed = performance.now() - startTime
      const progress = Math.min(elapsed / this.config.transitionDuration, 1)
      
      // Ease-out quad
      const eased = 1 - (1 - progress) * (1 - progress)
      outlineMesh.material.opacity = this.config.opacity * eased
      
      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }
    
    animate()
  }
  
  deselectObject() {
    if (!this.selectedObject) return
    
    // Remover outline
    if (this.selectedObject.userData.outlineMesh) {
      this.selectedObject.remove(this.selectedObject.userData.outlineMesh)
      this.selectedObject.userData.outlineMesh = null
    }
    
    // Restaurar material original si estaba guardado
    if (this.originalMaterials.has(this.selectedObject)) {
      this.selectedObject.material = this.originalMaterials.get(this.selectedObject)
      this.originalMaterials.delete(this.selectedObject)
    }
    
    console.log('🗑️ Outline removido del objeto')
    this.selectedObject = null
  }
  
  update() {
    // Mantener el outline sincronizado con el objeto
    if (this.selectedObject && this.selectedObject.userData.outlineMesh) {
      const outlineMesh = this.selectedObject.userData.outlineMesh
      outlineMesh.position.set(0, 0, 0)
      outlineMesh.rotation.set(0, 0, 0)
      outlineMesh.scale.set(1, 1, 1)
    }
  }
  
  dispose() {
    this.deselectObject()
    this.outlineMaterial.dispose()
    this.originalMaterials.clear()
  }
}