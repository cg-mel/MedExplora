<template>
  <v-app>
    <v-app-bar color="primary" density="compact">
      <v-app-bar-title>MedExplora - Guía Interactiva de Exploración Física</v-app-bar-title>
      <v-spacer></v-spacer>
      <v-chip color="white" text-color="primary" class="mr-2">
        v1.0
      </v-chip>
      <v-btn icon @click="showHelp">
        <v-icon>mdi-help-circle</v-icon>
      </v-btn>
    </v-app-bar>

    <v-main>
      <div class="scene-container">
        <EnhancedHumanModel />
      </div>
    </v-main>

    <!-- Dialog de ayuda -->
    <v-dialog v-model="helpDialog" max-width="500">
      <v-card>
        <v-card-title>Controles de MedExplora</v-card-title>
        <v-card-text>
          <h4>Controles de Cámara:</h4>
          <ul>
            <li><strong>Mouse:</strong> Arrastrar para rotar la vista</li>
            <li><strong>Rueda:</strong> Zoom in/out</li>
            <li><strong>Táctil:</strong> 1 dedo = rotar, 2 dedos = zoom</li>
            <li><strong>Teclado:</strong> R (reset)</li>
          </ul>
          
          <h4>Selección de Regiones:</h4>
          <ul>
            <li><strong>Click/Hover:</strong> Selecciona o muestra información de regiones</li>
            <li><strong>Tap:</strong> En dispositivos táctiles selecciona regiones</li>
          </ul>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="primary" @click="helpDialog = false">Cerrar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app>
</template>

<script setup>
import { ref } from 'vue'
import EnhancedHumanModel from './components/EnhancedHumanModel.vue'

const helpDialog = ref(false)

const showHelp = () => {
  helpDialog.value = true
}
</script>

<style>
.scene-container {
  width: 100%;
  height: calc(100vh - 64px);
  position: relative;
}
</style>