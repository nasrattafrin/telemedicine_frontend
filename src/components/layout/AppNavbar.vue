<template>
  <nav
    id="layout-navbar"
    class="layout-navbar container-xxl navbar navbar-expand-xl navbar-detached align-items-center bg-navbar-theme"
  >
    <div class="layout-menu-toggle navbar-nav me-3 d-xl-none">
      <a class="nav-item nav-link px-0" href="#" aria-label="Open menu" @click.prevent="$emit('open')">
        <i class="bx bx-menu bx-sm"></i>
      </a>
    </div>

    <div class="navbar-nav-right d-flex align-items-center">
      <h5 class="mb-0">{{ $route.meta.title }}</h5>

      <ul class="navbar-nav flex-row align-items-center ms-auto">
        <li class="nav-item navbar-dropdown dropdown-user dropdown">
          <a class="nav-link dropdown-toggle hide-arrow" href="#" data-bs-toggle="dropdown" aria-label="User menu">
            <div class="avatar avatar-online">
              <img src="/img/avatars/1.png" alt="" class="w-px-40 h-auto rounded-circle" />
            </div>
          </a>
          <ul class="dropdown-menu dropdown-menu-end">
            <li class="px-3 py-2 fw-semibold text-capitalize">{{ userName }}</li>
            <li><div class="dropdown-divider"></div></li>
            <li>
              <button type="button" class="dropdown-item" @click="logout">
                <i class="bx bx-power-off me-2"></i>
                <span class="align-middle">Log Out</span>
              </button>
            </li>
          </ul>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script>
export default {
  name: 'AppNavbar',
  emits: ['open'],
  computed: {
    userName() {
      const user = this.$store.state.user
      return user ? user.name : ''
    }
  },
 methods: {
  async logout() {
    await this.$store.dispatch('logout')
    this.$router.push('/login')
  }
}
}
</script>