// =============================================
// SERVICIO FRONTEND - Taxonomía y Caché
// =============================================

/**
 * Modelos de datos para el frontend
 */
export class Region {
  constructor(id, name, displayName, systems = []) {
    this.id = id
    this.name = name
    this.displayName = displayName
    this.systems = systems
    this._type = 'Region' // Para validaciones
  }
}

export class Sistema {
  constructor(id, name, displayName, description, techniques = []) {
    this.id = id
    this.name = name
    this.displayName = displayName
    this.description = description
    this.techniques = techniques
    this._type = 'Sistema'
  }
}

export class Tecnica {
  constructor(id, name, displayName, description, steps = [], media = []) {
    this.id = id
    this.name = name
    this.displayName = displayName
    this.description = description
    this.steps = steps
    this.media = media
    this._type = 'Tecnica'
  }
}

/**
 * Servicio principal de taxonomía para frontend
 * Maneja caché, validaciones y fallbacks
 */
export class TaxonomyService {
  constructor() {
    // Sistema de caché en memoria (frontend)
    this.cache = new Map()
    this.cacheTimestamps = new Map()
    this.cacheHits = 0
    this.cacheMisses = 0
    
    // Configuración
    this.config = {
      cacheDuration: 10 * 60 * 1000, // 10 minutos
      maxCacheSize: 100,
      enableLogging: process.env.NODE_ENV === 'development',
      fallbackEnabled: true
    }
    
    // ETag para invalidación (simulado en frontend)
    this.etag = `frontend-${Date.now()}`
    this.lastUpdated = Date.now()
    
    // Datos mock para desarrollo y fallback
    this.mockData = this.createMockData()
    
    this.init()
  }

  /**
   * Inicialización del servicio frontend
   */
  init() {
    console.log('🔄 Frontend: Inicializando TaxonomyService...')
    this.preloadCache()
    this.setupCacheCleanup()
    
    if (this.config.enableLogging) {
      this.logCacheStats()
    }
  }

  /**
   * Obtener sistemas por región (método principal)
   */
  async getSistemasByRegion(regionId) {
    const cacheKey = `sistemas_${regionId}`
    
    // 1. Validar caché frontend
    if (this.isCacheValid(cacheKey)) {
      this.cacheHits++
      this.logCache('HIT', `Sistemas para región: ${regionId}`)
      return this.cache.get(cacheKey)
    }

    this.cacheMisses++
    this.logCache('MISS', `Sistemas para región: ${regionId}`)
    
    try {
      // 2. Intentar obtener datos (simulando API/backend)
      const sistemas = await this.fetchSistemas(regionId)
      
      // 3. Validar datos recibidos
      const validatedSistemas = this.validateSistemas(sistemas, regionId)
      
      // 4. Guardar en caché frontend
      this.setCache(cacheKey, validatedSistemas)
      
      return validatedSistemas
      
    } catch (error) {
      console.error(`❌ Frontend: Error obteniendo sistemas para ${regionId}:`, error)
      
      // 5. Fallback a datos mock
      if (this.config.fallbackEnabled) {
        console.warn(`🔄 Frontend: Usando fallback para región ${regionId}`)
        return this.getFallbackSistemas(regionId)
      }
      
      throw error
    }
  }

  /**
   * Obtener técnicas por sistema
   */
  async getTecnicasBySistema(sistemaId) {
    const cacheKey = `tecnicas_${sistemaId}`
    
    if (this.isCacheValid(cacheKey)) {
      this.cacheHits++
      this.logCache('HIT', `Técnicas para sistema: ${sistemaId}`)
      return this.cache.get(cacheKey)
    }

    this.cacheMisses++
    this.logCache('MISS', `Técnicas para sistema: ${sistemaId}`)
    
    try {
      const tecnicas = await this.fetchTecnicas(sistemaId)
      const validatedTecnicas = this.validateTecnicas(tecnicas, sistemaId)
      this.setCache(cacheKey, validatedTecnicas)
      
      return validatedTecnicas
      
    } catch (error) {
      console.error(`❌ Frontend: Error obteniendo técnicas para ${sistemaId}:`, error)
      
      if (this.config.fallbackEnabled) {
        return this.getFallbackTecnicas()
      }
      
      throw error
    }
  }

  /**
   * Simulación de fetch desde API/backend
   */
  async fetchSistemas(regionId) {
    // Simular latencia de red
    await this.simulateNetworkDelay(100, 300)
    
    // Buscar en datos mock
    const region = this.mockData.find(r => 
      r.id === regionId || r.name === regionId
    )
    
    if (!region) {
      throw new Error(`REGION_NOT_FOUND: ${regionId}`)
    }
    
    // Simular actualización de ETag
    this.etag = `frontend-${Date.now()}`
    
    return region.systems
  }

  async fetchTecnicas(sistemaId) {
    await this.simulateNetworkDelay(50, 200)
    
    // Buscar en todos los sistemas mock
    for (const region of this.mockData) {
      for (const sistema of region.systems) {
        if (sistema.id === sistemaId || sistema.name === sistemaId) {
          return sistema.techniques
        }
      }
    }
    
    throw new Error(`SISTEMA_NOT_FOUND: ${sistemaId}`)
  }

  /**
   * Validaciones frontend
   */
  validateSistemas(sistemas, regionId) {
    if (!Array.isArray(sistemas)) {
      throw new Error(`VALIDATION_ERROR: Sistemas no es un array para región ${regionId}`)
    }
    
    return sistemas.map(sistema => {
      if (!sistema._type || sistema._type !== 'Sistema') {
        console.warn(`⚠️ Frontend: Sistema sin tipo válido, recreando:`, sistema.id)
        return new Sistema(
          sistema.id || sistema.name,
          sistema.name,
          sistema.displayName || sistema.name,
          sistema.description || 'Descripción no disponible',
          sistema.techniques || []
        )
      }
      return sistema
    })
  }

  validateTecnicas(tecnicas, sistemaId) {
    if (!Array.isArray(tecnicas)) {
      throw new Error(`VALIDATION_ERROR: Técnicas no es un array para sistema ${sistemaId}`)
    }
    
    return tecnicas.map(tecnica => {
      if (!tecnica._type || tecnica._type !== 'Tecnica') {
        console.warn(`⚠️ Frontend: Técnica sin tipo válido, recreando:`, tecnica.id)
        return new Tecnica(
          tecnica.id || tecnica.name,
          tecnica.name,
          tecnica.displayName || tecnica.name,
          tecnica.description || 'Descripción no disponible',
          tecnica.steps || [],
          tecnica.media || []
        )
      }
      return tecnica
    })
  }

  /**
   * Sistema de caché frontend
   */
  isCacheValid(cacheKey) {
    if (!this.cache.has(cacheKey)) return false
    
    const timestamp = this.cacheTimestamps.get(cacheKey)
    const age = Date.now() - timestamp
    
    return age < this.config.cacheDuration
  }

  setCache(key, data) {
    // Control de tamaño de caché
    if (this.cache.size >= this.config.maxCacheSize) {
      this.evictOldestCacheEntry()
    }
    
    this.cache.set(key, data)
    this.cacheTimestamps.set(key, Date.now())
  }

  evictOldestCacheEntry() {
    let oldestKey = null
    let oldestTime = Date.now()
    
    for (const [key, timestamp] of this.cacheTimestamps) {
      if (timestamp < oldestTime) {
        oldestTime = timestamp
        oldestKey = key
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey)
      this.cacheTimestamps.delete(oldestKey)
      console.log(`🗑️ Frontend: Evicting cache entry: ${oldestKey}`)
    }
  }

  /**
   * Fallbacks para modo offline/error
   */
  getFallbackSistemas(regionId) {
    const fallbackMap = {
      'head': [new Sistema('neurologico', 'neurologico', 'Sistema Neurológico', 'Evaluación de sistema nervioso', [])],
      'torax': [new Sistema('respiratorio', 'respiratorio', 'Sistema Respiratorio', 'Evaluación de pulmones y vías aéreas', [])],
      'abdomen': [new Sistema('gastrointestinal', 'gastrointestinal', 'Sistema Gastrointestinal', 'Evaluación de órganos digestivos', [])],
      'extremidades_superiores': [new Sistema('musculoesqueletico', 'musculoesqueletico', 'Sistema Musculoesquelético', 'Evaluación de músculos y huesos', [])],
      'extremidades_inferiores': [new Sistema('musculoesqueletico', 'musculoesqueletico', 'Sistema Musculoesquelético', 'Evaluación de músculos y huesos', [])]
    }
    
    return fallbackMap[regionId] || [
      new Sistema('general', 'general', 'Examen General', 'Evaluación general de la región', [])
    ]
  }

  getFallbackTecnicas() {
    return [
      new Tecnica('inspeccion', 'inspeccion', 'Inspección', 'Observación visual del área', [
        'Observar forma y color',
        'Buscar anomalías visibles'
      ]),
      new Tecnica('palpacion', 'palpacion', 'Palpación', 'Examen mediante tacto', [
        'Palpar suavemente el área',
        'Evaluar consistencia y sensibilidad'
      ])
    ]
  }

  /**
   * Utilidades
   */
  async simulateNetworkDelay(min, max) {
    const delay = min + Math.random() * (max - min)
    await new Promise(resolve => setTimeout(resolve, delay))
  }

  logCache(type, message) {
    if (this.config.enableLogging) {
      console.log(`📦 [CACHE ${type}] ${message}`)
    }
  }

  /**
   * Métodos de administración del caché frontend
   */
  clearCache() {
    this.cache.clear()
    this.cacheTimestamps.clear()
    this.cacheHits = 0
    this.cacheMisses = 0
    this.etag = `frontend-${Date.now()}`
    console.log('🗑️ Frontend: Caché limpiado completamente')
  }

  invalidateCache(pattern = null) {
    if (pattern) {
      // Invalidación selectiva
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key)
          this.cacheTimestamps.delete(key)
        }
      }
      console.log(`🔄 Frontend: Caché invalidado para patron: ${pattern}`)
    } else {
      // Invalidación completa
      this.clearCache()
    }
  }

  getCacheStats() {
    return {
      totalEntries: this.cache.size,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      hitRate: this.cacheHits + this.cacheMisses > 0 
        ? (this.cacheHits / (this.cacheHits + this.cacheMisses) * 100).toFixed(1)
        : 0,
      cacheDuration: this.config.cacheDuration,
      etag: this.etag,
      lastUpdated: new Date(this.lastUpdated).toISOString()
    }
  }

  logCacheStats() {
    const stats = this.getCacheStats()
    console.group('📊 Frontend: Estadísticas de Caché')
    console.log('Entradas en caché:', stats.totalEntries)
    console.log('Hits:', stats.cacheHits)
    console.log('Misses:', stats.cacheMisses)
    console.log('Tasa de acierto:', stats.hitRate + '%')
    console.log('ETag:', stats.etag)
    console.groupEnd()
  }

  /**
   * Precarga y mantenimiento del caché frontend
   */
  preloadCache() {
    console.log('📚 Frontend: Precargando caché con datos mock...')
    
    this.mockData.forEach(region => {
      const cacheKey = `sistemas_${region.id}`
      this.setCache(cacheKey, region.systems)
      
      // Precargar técnicas también
      region.systems.forEach(sistema => {
        const tecnicasKey = `tecnicas_${sistema.id}`
        this.setCache(tecnicasKey, sistema.techniques)
      })
    })
    
    console.log(`✅ Frontend: Precarga completada (${this.cache.size} entradas)`)
  }

  setupCacheCleanup() {
    // Limpieza automática cada minuto
    setInterval(() => {
      const now = Date.now()
      let cleaned = 0
      
      for (const [key, timestamp] of this.cacheTimestamps) {
        if (now - timestamp > this.config.cacheDuration) {
          this.cache.delete(key)
          this.cacheTimestamps.delete(key)
          cleaned++
        }
      }
      
      if (cleaned > 0 && this.config.enableLogging) {
        console.log(`🧹 Frontend: Limpieza automática (${cleaned} entradas expiradas)`)
      }
    }, 60 * 1000) // Cada minuto
  }

  /**
 * Datos mock para desarrollo frontend
 */
createMockData() {
  // Técnicas comunes
  const tecnicasGenerales = [
    new Tecnica('inspeccion', 'inspeccion', 'Inspección', 'Observación visual sistemática', [
      'Posicionar al paciente correctamente',
      'Observar forma, color, tamaño y simetría',
      'Buscar anomalías visibles'
    ]),
    new Tecnica('palpacion', 'palpacion', 'Palpación', 'Examen mediante tacto', [
      'Asegurar manos limpias y tibias',
      'Palpar suavemente con yemas de los dedos',
      'Evaluar consistencia, temperatura y sensibilidad'
    ]),
    new Tecnica('percusion', 'percusion', 'Percusión', 'Golpeteo para evaluar sonidos', [
      'Colocar mano plana sobre la zona',
      'Golpear con dedos de la otra mano',
      'Escuchar e interpretar los sonidos'
    ]),
    new Tecnica('auscultacion', 'auscultacion', 'Auscultación', 'Escucha de sonidos internos', [
      'Usar estetoscopio adecuado',
      'Aplicar suavemente sobre la piel',
      'Identificar sonidos normales y patológicos'
    ])
  ]

  // Sistemas por región - CORREGIDO: usar nombres consistentes
  const sistemasCabeza = [
    new Sistema('neurologico_cabeza', 'neurologico', 'Sistema Neurológico', 'Evaluación de nervios craneales y función cerebral', [
      tecnicasGenerales[0], // Inspección
      tecnicasGenerales[1]  // Palpación
    ]),
    new Sistema('sentidos_cabeza', 'sentidos', 'Sistema Sensorial', 'Evaluación de visión, audición, olfato y gusto', [
      tecnicasGenerales[0], // Inspección
      new Tecnica('prueba_agudeza_visual', 'prueba_agudeza_visual', 'Prueba de Agudeza Visual', 'Evaluación de la capacidad visual', [])
    ])
  ]

  const sistemasTorax = [
    new Sistema('respiratorio', 'respiratorio', 'Sistema Respiratorio', 'Evaluación de pulmones y vías respiratorias', [
      tecnicasGenerales[0], // Inspección
      tecnicasGenerales[1], // Palpación
      tecnicasGenerales[2], // Percusión
      tecnicasGenerales[3]  // Auscultación
    ]),
    new Sistema('cardiovascular_torax', 'cardiovascular', 'Sistema Cardiovascular', 'Evaluación de corazón y grandes vasos', [
      tecnicasGenerales[0], // Inspección
      tecnicasGenerales[1], // Palpación
      tecnicasGenerales[3]  // Auscultación
    ])
  ]

  const sistemasAbdomen = [
    new Sistema('gastrointestinal', 'gastrointestinal', 'Sistema Gastrointestinal', 'Evaluación de órganos digestivos', [
      tecnicasGenerales[0], // Inspección
      tecnicasGenerales[1], // Palpación
      tecnicasGenerales[2], // Percusión
      tecnicasGenerales[3]  // Auscultación
    ]),
    new Sistema('urinario', 'urinario', 'Sistema Urinario', 'Evaluación de riñones y vías urinarias', [
      tecnicasGenerales[1], // Palpación
      tecnicasGenerales[2]  // Percusión
    ])
  ]

  const sistemasExtremidades = [
    new Sistema('musculoesqueletico', 'musculoesqueletico', 'Sistema Musculoesquelético', 'Evaluación de músculos, huesos y articulaciones', [
      tecnicasGenerales[0], // Inspección
      tecnicasGenerales[1], // Palpación
      new Tecnica('evaluacion_rango_movimiento', 'evaluacion_rango_movimiento', 'Evaluación de Rango de Movimiento', 'Prueba de movilidad articular', [])
    ]),
    new Sistema('vascular_periferico', 'vascular_periferico', 'Sistema Vascular Periférico', 'Evaluación de circulación en extremidades', [
      tecnicasGenerales[0], // Inspección
      tecnicasGenerales[1], // Palpación
      new Tecnica('palpacion_pulsos', 'palpacion_pulsos', 'Palpación de Pulsos', 'Evaluación de pulsos periféricos', [])
    ])
  ]

  // Regiones principales - CORREGIDO: usar nombres consistentes con el modelo 3D
  return [
    new Region('head', 'head', 'Cabeza', sistemasCabeza),
    new Region('torso', 'torso', 'Tórax', sistemasTorax), // CORREGIDO: 'torso' en lugar de 'torax'
    new Region('abdomen', 'abdomen', 'Abdomen', sistemasAbdomen),
    new Region('arms', 'arms', 'Brazos', sistemasExtremidades),
    new Region('legs', 'legs', 'Piernas', sistemasExtremidades),
  ]
}
}

// Instancia singleton para toda la aplicación frontend
export const taxonomyService = new TaxonomyService()

// Hook para Vue 3 (Composition API)
export const useTaxonomy = () => {
  return taxonomyService
}