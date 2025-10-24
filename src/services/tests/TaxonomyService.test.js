import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { TaxonomyService, Region, Sistema, Tecnica } from '../TaxonomyService'

describe('TaxonomyService (Frontend)', () => {
  let service

  beforeEach(() => {
    service = new TaxonomyService()
    // Deshabilitar logs para pruebas
    service.config.enableLogging = false
  })

  afterEach(() => {
    service.clearCache()
  })

  describe('Modelos de datos', () => {
    it('debe crear instancias válidas de Region', () => {
      const region = new Region('test', 'test', 'Test Region')
      expect(region).toBeInstanceOf(Region)
      expect(region._type).toBe('Region')
      expect(region.systems).toEqual([])
    })

    it('debe crear instancias válidas de Sistema', () => {
      const sistema = new Sistema('test', 'test', 'Test Sistema', 'Descripción')
      expect(sistema).toBeInstanceOf(Sistema)
      expect(sistema._type).toBe('Sistema')
    })

    it('debe crear instancias válidas de Tecnica', () => {
      const tecnica = new Tecnica('test', 'test', 'Test Tecnica', 'Descripción')
      expect(tecnica).toBeInstanceOf(Tecnica)
      expect(tecnica._type).toBe('Tecnica')
    })
  })

  describe('getSistemasByRegion', () => {
    it('debe devolver sistemas válidos para una región existente', async () => {
      const sistemas = await service.getSistemasByRegion('head')
      
      expect(Array.isArray(sistemas)).toBe(true)
      expect(sistemas.length).toBeGreaterThan(0)
      sistemas.forEach(sistema => {
        expect(sistema._type).toBe('Sistema')
        expect(sistema.id).toBeDefined()
        expect(sistema.displayName).toBeDefined()
      })
    })

    it('debe usar caché en solicitudes repetidas', async () => {
      const statsBefore = service.getCacheStats()
      
      // Primera llamada
      await service.getSistemasByRegion('torax')
      // Segunda llamada (debería usar caché)
      await service.getSistemasByRegion('torax')
      
      const statsAfter = service.getCacheStats()
      expect(statsAfter.cacheHits).toBeGreaterThan(statsBefore.cacheHits)
    })

    it('debe manejar regiones no encontradas con fallback', async () => {
      const sistemas = await service.getSistemasByRegion('region_inexistente')
      
      expect(Array.isArray(sistemas)).toBe(true)
      expect(sistemas.length).toBeGreaterThan(0)
      // Debería devolver el fallback general
      expect(sistemas[0].id).toBe('general')
    })
  })

  describe('Sistema de caché', () => {
    it('debe validar correctamente la expiración de caché', () => {
      const cacheKey = 'test_key'
      service.setCache(cacheKey, ['test_data'])
      
      // Debería ser válido inmediatamente
      expect(service.isCacheValid(cacheKey)).toBe(true)
    })

    it('debe limpiar entradas antiguas automáticamente', () => {
      // Forzar tamaño máximo pequeño para prueba
      service.config.maxCacheSize = 2
      
      service.setCache('key1', 'data1')
      service.setCache('key2', 'data2')
      service.setCache('key3', 'data3') // Debería evictar key1
      
      expect(service.cache.has('key1')).toBe(false)
      expect(service.cache.has('key2')).toBe(true)
      expect(service.cache.has('key3')).toBe(true)
    })
  })

  describe('Validaciones', () => {
    it('debe validar que los sistemas sean arrays', async () => {
      // Mock para forzar error de validación
      service.fetchSistemas = async () => 'not_an_array'
      
      await expect(service.getSistemasByRegion('head'))
        .rejects.toThrow('VALIDATION_ERROR')
    })

    it('debe normalizar datos sin tipo válido', async () => {
      const rawSistema = {
        id: 'test',
        name: 'test',
        displayName: 'Test',
        description: 'Test desc'
        // Sin _type
      }
      
      service.fetchSistemas = async () => [rawSistema]
      
      const sistemas = await service.getSistemasByRegion('test')
      expect(sistemas[0]._type).toBe('Sistema')
      expect(sistemas[0]).toBeInstanceOf(Sistema)
    })
  })

  describe('Estadísticas y monitoreo', () => {
    it('debe calcular correctamente la tasa de acierto', async () => {
      await service.getSistemasByRegion('head') // Miss
      await service.getSistemasByRegion('head') // Hit
      
      const stats = service.getCacheStats()
      expect(stats.hitRate).toBe('50.0') // 1 hit / 2 total
    })

    it('debe mantener un ETag actualizado', () => {
      const initialETag = service.etag
      service.invalidateCache()
      
      expect(service.etag).not.toBe(initialETag)
      expect(service.etag).toContain('frontend-')
    })
  })
})