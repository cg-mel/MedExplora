import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ModelSegmenter } from './ModelSegmenter.js'

export class ModelLoader {
  constructor() {
    this.loader = new GLTFLoader()
    this.regions = new Map()
    this.originalModel = null
  }

  loadHumanModel(scene, onLoad, onProgress, onError) {
    console.log('🔄 Cargando modelo GLB...')
    
    const modelPath = 'src/assets/models/human-body.glb' // Ajusta esta ruta
    
    this.loader.load(
      modelPath,
      (gltf) => {
        console.log('✅ Modelo GLB cargado exitosamente:', gltf)
        this.setupGLTFModel(gltf, scene, onLoad)
      },
      (progress) => {
        const percent = (progress.loaded / progress.total * 100) || 0
        console.log(`📦 Cargando modelo: ${percent.toFixed(1)}%`)
        if (onProgress) onProgress(percent)
      },
      (error) => {
        console.error('❌ Error cargando modelo GLB:', error)
        if (onError) onError(error)
      }
    )
  }

  setupGLTFModel(gltf, scene, onLoad) {
    this.originalModel = gltf.scene
    this.originalModel.name = 'human_body_original'

    // Normalizar el modelo
    this.normalizeModel(this.originalModel)

    // Segmentar automáticamente el modelo
    const segmentation = ModelSegmenter.segmentHumanBody(this.originalModel)
    this.regions = segmentation.regions

    // Agregar el modelo original a la escena
    scene.add(this.originalModel)

    // Opcional: crear visualizaciones de las regiones (para debug)
    // ModelSegmenter.createRegionVisualizations(this.regions, scene)

    console.log(`✅ Modelo segmentado: ${this.regions.size} regiones creadas`)
    
    if (onLoad) {
      onLoad(this.regions)
    }
  }

  normalizeModel(model) {
    const box = new THREE.Box3().setFromObject(model)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    
    // Centrar el modelo
    model.position.x = -center.x
    model.position.y = -center.y
    model.position.z = -center.z
    
    // Escalar a un tamaño manejable
    const maxDim = Math.max(size.x, size.y, size.z)
    const scale = 2 / maxDim
    model.scale.setScalar(scale)
    
    console.log('📐 Modelo normalizado:', { center, size, scale })
  }

  getRegionInfo(regionName) {
    const region = this.regions.get(regionName)
    if (!region) return null

    return {
      name: region.name,
      regionId: region.userData?.regionId,
      position: region.position,
      id: region.id
    }
  }

  getAllRegions() {
    return Array.from(this.regions.keys())
  }

  /**
   * Método para obtener el mesh original de una región
   */
  getRegionMesh(regionId) {
    return this.regions.get(regionId)
  }
}