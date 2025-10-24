import * as THREE from 'three'

export class ColorSegmenter {
  
  /**
   * Crea materiales de diferentes colores para cada región
   */
  static createColoredRegions(model) {
    console.log('🎨 Creando segmentación por colores...')
    
    const regions = new Map()
    let regionIndex = 0
    
    const regionColors = [
      0xff6b6b, // Cabeza - Rojo
      0x4ecdc4, // Torso - Turquesa  
      0x45b7d1, // Abdomen - Azul
      0x96ceb4, // Brazos - Verde
      0xdda0dd, // Piernas - Violeta
    ]
    
    const regionNames = [
      'head', 'torso', 'abdomen', 'arms', 'legs'
    ]
    
    model.traverse((child) => {
      if (child.isMesh) {
        // Crear un nuevo material para cada "región" (en este caso, para cada mesh)
        const regionId = regionNames[regionIndex % regionNames.length]
        const color = regionColors[regionIndex % regionColors.length]
        
        const newMaterial = new THREE.MeshPhongMaterial({
          color: color,
          transparent: true,
          opacity: 0.8,
          shininess: 30
        })
        
        child.material = newMaterial
        child.userData.regionId = regionId
        child.name = regionId
        
        regions.set(regionId, child)
        regionIndex++
        
        console.log(`🎨 Asignado color a región: ${regionId}`)
      }
    })
    
    return regions
  }
}