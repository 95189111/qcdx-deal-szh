<template>
  <div class="app-layout">
    <Header v-if="!$route.meta.standalone" />
    <main class="main-content">
      <router-view />
    </main>
    <Footer v-if="!$route.meta.standalone" />
  </div>
</template>

<script setup>
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
</script>

<style lang="less">
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  background: var(--paper);
}
</style>
