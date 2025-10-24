import { createRouter, createWebHistory } from 'vue-router'
import { navigationFlowService } from '../services/NavigationFlowService.js'
import { taxonomyService } from '../services/TaxonomyService.js'

// Componentes (pueden ser los mismos o componentes específicos para rutas)
const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../components/EnhancedHumanModel.vue'),
    meta: { title: 'MedExplora - Inicio' }
  },
  {
    path: '/region/:regionId',
    name: 'region',
    component: () => import('../components/EnhancedHumanModel.vue'),
    meta: { title: 'MedExplora - Región' },
    beforeEnter: validateRegion
  },
  {
    path: '/region/:regionId/sistema/:sistemaId',
    name: 'sistema',
    component: () => import('../components/EnhancedHumanModel.vue'),
    meta: { title: 'MedExplora - Sistema' },
    beforeEnter: validateSistema
  },
  {
    path: '/region/:regionId/sistema/:sistemaId/tecnica/:tecnicaId',
    name: 'tecnica',
    component: () => import('../components/EnhancedHumanModel.vue'),
    meta: { title: 'MedExplora - Técnica' },
    beforeEnter: validateTecnica
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../components/NotFound.vue'),
    meta: { title: 'MedExplora - No Encontrado' }
  }
]

// Guardas de ruta
async function validateRegion(to) {
  const { regionId } = to.params
  
  try {
    // Verificar que la región existe
    const sistemas = await taxonomyService.getSistemasByRegion(regionId)
    
    if (sistemas.length === 0) {
      console.warn(`⚠️ Región sin sistemas: ${regionId}`)
      return { name: 'not-found' }
    }
    
    // Actualizar estado de navegación
    await navigationFlowService.handleRegionSelected(regionId)
    
    return true
  } catch (error) {
    console.error(`❌ Región no válida: ${regionId}`, error)
    return { name: 'not-found' }
  }
}

async function validateSistema(to) {
  const { regionId, sistemaId } = to.params
  
  try {
    // Validar región primero
    const sistemas = await taxonomyService.getSistemasByRegion(regionId)
    const sistema = sistemas.find(s => s.id === sistemaId || s.name === sistemaId)
    
    if (!sistema) {
      console.warn(`⚠️ Sistema no encontrado: ${sistemaId} en región ${regionId}`)
      return { name: 'not-found' }
    }
    
    // Actualizar estado de navegación
    await navigationFlowService.handleSistemaSelected(sistema, regionId)
    
    return true
  } catch (error) {
    console.error(`❌ Sistema no válido: ${sistemaId}`, error)
    return { name: 'not-found' }
  }
}

async function validateTecnica(to) {
  const { regionId, sistemaId, tecnicaId } = to.params
  
  try {
    // Validar sistema primero
    const sistemas = await taxonomyService.getSistemasByRegion(regionId)
    const sistema = sistemas.find(s => s.id === sistemaId || s.name === sistemaId)
    
    if (!sistema) {
      return { name: 'not-found' }
    }
    
    // Validar técnica
    const tecnicas = await taxonomyService.getTecnicasBySistema(sistemaId)
    const tecnica = tecnicas.find(t => t.id === tecnicaId || t.name === tecnicaId)
    
    if (!tecnica) {
      console.warn(`⚠️ Técnica no encontrada: ${tecnicaId} en sistema ${sistemaId}`)
      return { name: 'not-found' }
    }
    
    // Actualizar estado de navegación
    await navigationFlowService.handleTecnicaSelected(tecnica, sistema, regionId)
    
    return true
  } catch (error) {
    console.error(`❌ Técnica no válida: ${tecnicaId}`, error)
    return { name: 'not-found' }
  }
}

// Crear router
const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // Mantener posición al navegar
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

// Sincronizar estado con rutas
router.afterEach((to) => {
  // Actualizar título de la página
  if (to.meta.title) {
    document.title = to.meta.title
  }
  
  // Log de navegación
  console.log(`📍 Navegación: ${to.fullPath}`)
})

// Manejar navegación del browser (back/forward)
window.addEventListener('popstate', () => {
  console.log('🔙 Navegación del browser detectada')
  // El router de Vue ya maneja esto automáticamente
})

export default router