<template>
  <aside id="layout-menu" class="layout-menu menu-vertical menu bg-menu-theme">
    <div class="app-brand demo">
      <router-link to="/" class="app-brand-link gap-2">
        <i class="bx bx-plus-medical app-brand-icon"></i>
        <span class="app-brand-text text-body fw-bolder fs-4">Telemedicine</span>
      </router-link>
      <a
        href="#"
        class="layout-menu-toggle menu-link text-large ms-auto d-block d-xl-none"
        aria-label="Close menu"
        @click.prevent="$emit('close')"
      >
        <i class="bx bx-chevron-left bx-sm align-middle"></i>
      </a>
    </div>

    <ul class="menu-inner py-1">
      <li
        v-for="item in items"
        :key="item.to"
        class="menu-item"
        :class="{ active: $route.path === item.to }"
      >
        <router-link :to="item.to" class="menu-link">
          <i class="menu-icon tf-icons bx" :class="item.icon"></i>
          <div>{{ item.title }}</div>
        </router-link>
      </li>
    </ul>
  </aside>
</template>

<script>
import menu from '@/menu'

export default {
  name: 'AppSidebar',
  emits: ['close'],
  computed: {
    items() {
      return menu[this.$store.getters.role] || []
    }
  }
}
</script>