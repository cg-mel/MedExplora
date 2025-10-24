<template>
  <div class="not-found-container">
    <div class="not-found-content">
      <v-icon size="64" color="grey-lighten-1" class="not-found-icon">
        mdi-magnify-close
      </v-icon>
      
      <h1 class="not-found-title">Contenido No Encontrado</h1>
      
      <p class="not-found-message">
        La región, sistema o técnica que buscas no está disponible.
      </p>
      
      <div class="not-found-actions">
        <v-btn @click="goHome" color="primary" large>
          <v-icon start>mdi-home</v-icon>
          Volver al Inicio
        </v-btn>
        
        <v-btn @click="goBack" color="secondary" variant="outlined" large>
          <v-icon start>mdi-arrow-left</v-icon>
          Regresar
        </v-btn>
      </div>
      
      <div class="not-found-debug" v-if="debugInfo">
        <details>
          <summary>Información técnica</summary>
          <pre>{{ debugInfo }}</pre>
        </details>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const debugInfo = ref(null)

const goHome = () => {
  router.push('/')
}

const goBack = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    goHome()
  }
}

onMounted(() => {
  // Capturar información de debug
  debugInfo.value = {
    path: window.location.pathname,
    href: window.location.href,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent
  }
  
  console.warn('⚠️ Página no encontrada:', window.location.pathname)
})
</script>

<style scoped>
.not-found-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.not-found-content {
  background: white;
  border-radius: 12px;
  padding: 40px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  max-width: 500px;
  width: 100%;
}

.not-found-icon {
  margin-bottom: 20px;
}

.not-found-title {
  color: #333;
  margin-bottom: 16px;
  font-size: 1.8rem;
  font-weight: 600;
}

.not-found-message {
  color: #666;
  margin-bottom: 30px;
  font-size: 1.1rem;
  line-height: 1.5;
}

.not-found-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 30px;
}

.not-found-debug {
  margin-top: 20px;
  text-align: left;
}

.not-found-debug details {
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  padding: 10px;
}

.not-found-debug summary {
  cursor: pointer;
  font-weight: 500;
  color: #666;
}

.not-found-debug pre {
  background: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
  margin-top: 10px;
  font-size: 0.8rem;
  overflow-x: auto;
}

/* Responsive */
@media (max-width: 768px) {
  .not-found-content {
    padding: 30px 20px;
  }
  
  .not-found-actions {
    flex-direction: column;
  }
  
  .not-found-actions .v-btn {
    width: 100%;
  }
}
</style>