<template>
  <footer class="content-footer footer bg-footer-theme">
    <div class="container-xxl d-flex flex-wrap justify-content-between py-2">
      <div>&copy; {{ year }} Telemedicine</div>
      <div>
        Theme by
        <a href="https://themeselection.com" target="_blank" rel="noopener" class="footer-link fw-bolder">ThemeSelection</a>
      </div>
    </div>
  </footer>
</template>

<script>
export default {
  name: 'AppFooter',
  data() {
    return { year: new Date().getFullYear() }
  }
}
</script>