import * as THREE from 'three'

export class ModelSegmenter {
  
  /**
   * Segmenta automáticamente un modelo humano por bounding boxes
   */
  static segmentHumanBody(model) {
    console.log('🔧 Iniciando segmentación automática del modelo...')
    
    const regions = new Map()
    const bboxes = new Map()
    
    // Obtener el bounding box completo del modelo
    const globalBox = new THREE.Box3().setFromObject(model)
    const globalSize = globalBox.getSize(new THREE.Vector3())
    const globalCenter = globalBox.getCenter(new THREE.Vector3())
    
    console.log('📐 Dimensiones del modelo:', {
      width: globalSize.x,
      height: globalSize.y, 
      depth: globalSize.z,
      center: globalCenter
    })
    
    // Definir regiones anatómicas basadas en porcentajes de altura
    const segments = {
      'head': {
        minY: globalBox.min.y + globalSize.y * 0.85,
        maxY: globalBox.max.y,
        color: 0xff6b6b // Rojo
      },
      'torso': {
        minY: globalBox.min.y + globalSize.y * 0.5,
        maxY: globalBox.min.y + globalSize.y * 0.85,
        color: 0x4ecdc4 // Turquesa
      },
      'abdomen': {
        minY: globalBox.min.y + globalSize.y * 0.3,
        maxY: globalBox.min.y + globalSize.y * 0.5,
        color: 0x45b7d1 // Azul
      },
      'arms': {
        // Cubrimos ambos lados (de extremo a extremo en X)
        minX: globalBox.min.x,
        maxX: globalBox.max.x,
        minY: globalBox.min.y + globalSize.y * 0.3,
        maxY: globalBox.min.y + globalSize.y * 0.85,
        color: 0xffeaa7 // Amarillo claro
      },
      'legs': {
        minY: globalBox.min.y,
        maxY: globalBox.min.y + globalSize.y * 0.3,
        minX: globalBox.min.x,
        maxX: globalBox.max.x,
        color: 0xdda0dd // Violeta
      }
    }
    
    // Crear geometrías de bounding box para cada región
    model.traverse((child) => {
      if (child.isMesh) {
        const childBox = new THREE.Box3().setFromObject(child)
        const childCenter = childBox.getCenter(new THREE.Vector3())
        
        for (const [regionId, bounds] of Object.entries(segments)) {
          if (this.isPointInBounds(childCenter, bounds)) {
            // Crear una geometría de bounding box para esta región
            const regionBox = this.createRegionBox(childBox, regionId, bounds.color)
            regionBox.userData.regionId = regionId
            regionBox.name = regionId
            
            regions.set(regionId, regionBox)
            bboxes.set(regionId, childBox.clone())
            
            console.log(`✅ Región asignada: ${regionId}`, childCenter)
            break
          }
        }
      }
    })
    
    console.log(`🎯 Segmentación completada: ${regions.size} regiones creadas`)
    return { regions, bboxes, segments }
  }
  
  /**
   * Verifica si un punto está dentro de los límites de una región
   */
  static isPointInBounds(point, bounds) {
    // Verificar límites en Y (altura)
    if (bounds.minY !== undefined && point.y < bounds.minY) return false
    if (bounds.maxY !== undefined && point.y > bounds.maxY) return false
    
    // Verificar límites en X (ancho)
    if (bounds.minX !== undefined && point.x < bounds.minX) return false
    if (bounds.maxX !== undefined && point.x > bounds.maxX) return false
    
    return true
  }
  
  /**
   * Crea una geometría de caja para representar la región
   */
  static createRegionBox(originalBox, regionId, color) {
    const size = originalBox.getSize(new THREE.Vector3())
    const center = originalBox.getCenter(new THREE.Vector3())
    
    // Ajustar el tamaño de la caja para mejor visualización
    const boxGeometry = new THREE.BoxGeometry(size.x, size.y, size.z)
    const boxMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.3,
      wireframe: false,
      side: THREE.DoubleSide
    })
    
    const boxMesh = new THREE.Mesh(boxGeometry, boxMaterial)
    boxMesh.position.copy(center)
    boxMesh.name = regionId
    boxMesh.visible = false // Ocultar por defecto
    
    return boxMesh
  }
  
  /**
   * Crea visualizaciones de las regiones segmentadas (para debug)
   */
  static createRegionVisualizations(regions, scene) {
    regions.forEach((regionMesh, regionId) => {
      // Hacer visible la región
      regionMesh.visible = true
      
      // Agregar outline
      const edges = new THREE.EdgesGeometry(regionMesh.geometry)
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: regionMesh.material.color })
      )
      line.position.copy(regionMesh.position)
      line.name = `${regionId}_outline`
      
      scene.add(regionMesh)
      scene.add(line)
    })
    
    console.log('👁️ Visualizaciones de regiones creadas')
  }
}