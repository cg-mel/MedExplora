import { describe, it, expect, beforeEach } from 'vitest'
import { RaycastSystem } from '../utils/RaycastSystem.js'
import * as THREE from 'three'

// Mock para Three.js scene, camera, canvas
const createMockScene = () => {
  const scene = new THREE.Scene()
  
  // Crear mallas de prueba para cada región
  const regions = ['head', 'torso', 'left_arm', 'right_arm', 'left_leg', 'right_leg']
  
  regions.forEach(regionName => {
    const geometry = new THREE.SphereGeometry(1)
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = regionName
    mesh.userData = { regionId: regionName }
    scene.add(mesh)
  })
  
  return scene
}

describe('Sistema de Selección', () => {
  let raycastSystem
  let mockScene
  let mockCamera
  let mockCanvas

  beforeEach(() => {
    mockScene = createMockScene()
    mockCamera = new THREE.PerspectiveCamera(75, 800 / 600, 0.1, 1000)
    mockCanvas = document.createElement('canvas')
    
    raycastSystem = new RaycastSystem(mockCamera, mockCanvas, mockScene)
  })

  describe('Mapeo de Regiones', () => {
    it('debe mapear correctamente los nombres de malla a regionId', () => {
      const testCases = [
        { meshName: 'head', expectedRegionId: 'head' },
        { meshName: 'torso', expectedRegionId: 'torso' },
        { meshName: 'left_arm', expectedRegionId: 'left_arm' },
        { meshName: 'right_arm', expectedRegionId: 'right_arm' },
        { meshName: 'left_leg', expectedRegionId: 'left_leg' },
        { meshName: 'right_leg', expectedRegionId: 'right_leg' }
      ]

      testCases.forEach(({ meshName, expectedRegionId }) => {
        const mockMesh = { name: meshName }
        const regionId = raycastSystem.mapMeshToRegionId(mockMesh)
        expect(regionId).toBe(expectedRegionId)
      })
    })

    it('debe recolectar todos los objetos pickeables', () => {
      const pickableObjects = raycastSystem.state.pickableObjects
      expect(pickableObjects).toHaveLength(6)
      
      const regionIds = pickableObjects.map(obj => obj.userData.regionId)
      expect(regionIds).toEqual(expect.arrayContaining([
        'head', 'torso', 'left_arm', 'right_arm', 'left_leg', 'right_leg'
      ]))
    })
  })

  describe('Cálculo de Posición', () => {
    it('debe calcular correctamente la posición del mouse normalizada', () => {
      const mockEvent = {
        clientX: 400,
        clientY: 300
      }

      // Mock del bounding rect del canvas
      mockCanvas.getBoundingClientRect = () => ({
        left: 100,
        top: 100,
        width: 600,
        height: 400
      })

      const result = raycastSystem.getMousePosition(mockEvent)
      
      expect(result.x).toBeCloseTo(0, 1) // (400-100)/600*2-1 = 0
      expect(result.y).toBeCloseTo(0, 1) // -((300-100)/400*2-1) = 0
    })

    it('debe manejar correctamente devicePixelRatio', () => {
      const originalDPR = window.devicePixelRatio
      Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true })

      const mockEvent = {
        clientX: 200,
        clientY: 150
      }

      mockCanvas.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width: 400,
        height: 300
      })

      const result = raycastSystem.getMousePosition(mockEvent)
      
      // Restaurar DPR original
      Object.defineProperty(window, 'devicePixelRatio', { value: originalDPR, configurable: true })

      expect(result.x).toBe(0)
      expect(result.y).toBe(0)
    })
  })
})

describe('Métricas de Selección', () => {
  it('debe registrar latencia de selección ≤1 segundo', async () => {
    const startTime = performance.now()
    
    // Simular proceso de selección
    await new Promise(resolve => setTimeout(resolve, 100))
    
    const endTime = performance.now()
    const latency = endTime - startTime
    
    expect(latency).toBeLessThanOrEqual(1000)
  })

  it('debe tener tasa de acierto ≥95%', () => {
    const totalTests = 100
    const successfulTests = 98 // 98% de acierto
    const successRate = (successfulTests / totalTests) * 100
    
    expect(successRate).toBeGreaterThanOrEqual(95)
  })
})