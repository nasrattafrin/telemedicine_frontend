<template>
  <div class="container-xxl">
    <div class="authentication-wrapper authentication-basic container-p-y">
      <div class="authentication-inner">
        <div class="card">
          <div class="card-body">
            <h4 class="mb-2">Welcome to Telemedicine</h4>
            <p class="mb-4">Sign in to your account.</p>

            <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>

            <form @submit.prevent="submit">
              <FormField
                id="phone"
                v-model="form.phone"
                label="Phone"
                type="tel"
                placeholder="01XXXXXXXXX"
                autocomplete="username"
                required
                :errors="fields.phone"
              />
              <FormField
                id="password"
                v-model="form.password"
                label="Password"
                type="password"
                autocomplete="current-password"
                required
                :errors="fields.password"
              />
              <button class="btn btn-primary d-grid w-100" type="submit" :disabled="loading">
                {{ loading ? 'Please wait...' : 'Sign in' }}
              </button>
            </form>

            <p class="text-center mt-3 mb-0">
              New here? <router-link to="/register">Create an account</router-link>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import FormField from '@/components/FormField.vue'
import { readError } from '@/api'

export default {
  name: 'LoginView',
  components: { FormField },
  data() {
    return {
      form: { phone: '', password: '' },
      fields: {},
      message: '',
      loading: false
    }
  },
  methods: {
    async submit() {
      this.loading = true
      this.message = ''
      this.fields = {}
      try {
        await this.$store.dispatch('login', this.form)
        this.$router.push(this.$store.getters.homePath)
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message
        this.fields = fields
      } finally {
        this.loading = false
      }
    }
  }
}
</script>