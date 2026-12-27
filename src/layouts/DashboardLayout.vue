<template>
  <div class="layout-wrapper layout-content-navbar">
    <div class="layout-container">
      <AppSidebar @close="closeMenu" />

      <div class="layout-page">
        <AppNavbar @open="openMenu" />

        <div class="content-wrapper">
          <main class="container-xxl flex-grow-1 container-p-y">
            <router-view />
          </main>
          <AppFooter />
        </div>
      </div>
    </div>
    <div class="layout-overlay" @click="closeMenu"></div>
  </div>
</template>

<script>
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppNavbar from '@/components/layout/AppNavbar.vue'
import AppFooter from '@/components/layout/AppFooter.vue'

export default {
  name: 'DashboardLayout',
  components: { AppSidebar, AppNavbar, AppFooter },
  watch: {
    // Close the mobile menu after the page changes.
    $route() {
      this.closeMenu()
    }
  },
  beforeUnmount() {
    this.closeMenu()
  },
  methods: {
    openMenu() {
      document.documentElement.classList.add('layout-menu-expanded')
    },
    closeMenu() {
      document.documentElement.classList.remove('layout-menu-expanded')
    }
  }
}
</script>