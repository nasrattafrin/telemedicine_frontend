<template>
  <header class="bg-white shadow-sm">
    <div class="container-xxl d-flex justify-content-between align-items-center py-3">
      <span class="fw-bolder fs-4">
        <i class="bx bx-plus-medical app-brand-icon align-middle"></i> Telemedicine
      </span>
      <router-link :to="$store.getters.homePath" class="btn btn-primary">
        {{ $store.getters.isLoggedIn ? 'Dashboard' : 'Login' }}
      </router-link>
    </div>
  </header>

  <main class="container-xxl py-5">
    <div class="row align-items-center">
      <div class="col-md-7">
        <h1 class="fw-bold mb-3">See a verified doctor from home</h1>
        <p class="lead mb-4">Book an appointment, join a call and keep your family's records in one place.</p>
        <router-link :to="$store.getters.homePath" class="btn btn-primary btn-lg">Get started</router-link>
      </div>
      <div class="col-md-5 text-center mt-4 mt-md-0">
        <img src="/img/illustrations/man-with-laptop-light.png" alt="" class="img-fluid" />
      </div>
    </div>
  </main>
</template>

<script>
export default {
  name: 'HomeView'
}
</script>