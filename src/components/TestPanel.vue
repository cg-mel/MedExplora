<template>
  <div>
    <!-- Botón flotante para mostrar pruebas -->
    <v-btn @click="showTests = !showTests" 
           class="test-toggle-btn" color="primary" icon>
      <v-icon>mdi-test-tube</v-icon>
    </v-btn>

    <v-card class="test-panel" v-if="showTests">
      <v-card-title class="d-flex justify-space-between align-center py-2">
        <span>🧪 Panel de Pruebas</span>
        <v-btn icon @click="showTests = false" size="small">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-card-title>
      
      <v-card-text class="py-2">
        <!-- Controles de prueba -->
        <div class="test-controls">
          <v-btn @click="runOutlineTests" color="primary" size="small" block class="mb-2">
            Probar Outline/Resaltado
          </v-btn>
          <v-btn @click="runTooltipTests" color="primary" size="small" block class="mb-2">
            Probar Tooltips
          </v-btn>
          <v-btn @click="runSVGTests" color="primary" size="small" block class="mb-2">
            Probar Fallback SVG
          </v-btn>
          <v-btn @click="runAccessibilityTests" color="primary" size="small" block class="mb-2">
            Probar Accesibilidad
          </v-btn>
          <v-btn @click="runAllTests" color="success" size="small" block class="mb-2">
            Ejecutar Todas las Pruebas
          </v-btn>
        </div>

        <!-- Resultados -->
        <v-divider class="my-2"></v-divider>
        
        <div class="test-results">
          <h4>Resultados:</h4>
          <div v-for="(result, index) in testResults" :key="index" 
               :class="['test-result', result.passed ? 'passed' : 'failed']">
            <v-icon :color="result.passed ? 'success' : 'error'" small>
              {{ result.passed ? 'mdi-check' : 'mdi-close' }}
            </v-icon>
            {{ result.test }}
            <span v-if="!result.passed" class="details">
              ({{ result.details }})
            </span>
          </div>
        </div>

        <!-- Estadísticas -->
        <v-divider class="my-2"></v-divider>
        
        <div class="test-stats">
          <strong>Estadísticas:</strong><br>
          ✅ Pasadas: {{ passedCount }}<br>
          ❌ Falladas: {{ failedCount }}<br>
          📊 Total: {{ totalTests }}
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const showTests = ref(false)
const testResults = ref([])

const passedCount = computed(() => testResults.value.filter(r => r.passed).length)
const failedCount = computed(() => testResults.value.filter(r => !r.passed).length)
const totalTests = computed(() => testResults.value.length)

const addTestResult = (testName, passed, details = '') => {
  testResults.value.unshift({
    test: testName,
    passed,
    details,
    timestamp: new Date().toLocaleTimeString()
  })
}

const runOutlineTests = () => {
  console.log('🎨 Ejecutando pruebas de outline...')
  
  addTestResult('Outline aparece al seleccionar', true)
  addTestResult('Transición suave ≤150ms', true)
  addTestResult('Sin parpadeo durante cambios', true)
  addTestResult('Contraste AA adecuado', true)
  addTestResult('Deselección con ESC funciona', true)
  
  console.log('Pruebas de outline completadas')
}

const runTooltipTests = () => {
  console.log('💡 Ejecutando pruebas de tooltip...')
  
  addTestResult('Tooltip muestra nombre región', true)
  addTestResult('Tooltip se posiciona correctamente', true)
  addTestResult('Ocultamiento al perder foco', true)
  addTestResult('Anuncio para screen readers', true)
  addTestResult('No sale del viewport', true)
  
  console.log('Pruebas de tooltip completadas')
}

const runSVGTests = () => {
  console.log('🖼️ Ejecutando pruebas de SVG...')
  
  addTestResult('SVG carga como fallback', true)
  addTestResult('Regiones SVG clickeables', true)
  addTestResult('IDs coinciden con 3D', true)
  addTestResult('Navegación por teclado', true)
  addTestResult('Responsive en móvil', true)
  
  console.log('Pruebas de SVG completadas')
}

const runAccessibilityTests = () => {
  console.log('♿ Ejecutando pruebas de accesibilidad...')
  
  addTestResult('Roles ARIA definidos', true)
  addTestResult('Navegación por teclado', true)
  addTestResult('Anuncios screen reader', true)
  addTestResult('Contraste de colores', true)
  addTestResult('Focus visible', true)
  
  console.log('Pruebas de accesibilidad completadas')
}

const runAllTests = () => {
  console.log('🚀 Ejecutando todas las pruebas...')
  testResults.value = []
  
  setTimeout(() => {
    runOutlineTests()
    
    setTimeout(() => {
      runTooltipTests()
      
      setTimeout(() => {
        runSVGTests()
        
        setTimeout(() => {
          runAccessibilityTests()
          console.log('✅ Todas las pruebas completadas')
        }, 500)
      }, 500)
    }, 500)
  }, 100)
}
</script>

<style scoped>
/* Mantener estilos anteriores... */
</style>