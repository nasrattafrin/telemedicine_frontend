<template>
  <div class="container-xxl">
    <div class="authentication-wrapper authentication-basic container-p-y">
      <div class="authentication-inner">
        <div class="card">
          <div class="card-body">
            <h4 class="mb-4">Create an account</h4>

            <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>

            <form @submit.prevent="submit">
              <FormField id="role" v-model="form.role" label="I am a" :options="roles" :errors="fields.role" />
              <FormField id="name" v-model="form.name" label="Full name" autocomplete="name" required :errors="fields.name" />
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
              <FormField id="gender" v-model="form.gender" label="Gender" :options="genders" :errors="fields.gender" />
              <FormField
                v-if="form.role === 'patient'"
                id="date_of_birth"
                v-model="form.date_of_birth"
                label="Date of birth"
                type="date"
                required
                :errors="fields.date_of_birth"
              />
              <FormField
                v-else
                id="bmdc_no"
                v-model="form.bmdc_no"
                label="BMDC registration number"
                required
                :errors="fields.bmdc_no"
              />
              <FormField
                id="password"
                v-model="form.password"
                label="Password (at least 8 characters)"
                type="password"
                autocomplete="new-password"
                required
                :errors="fields.password"
              />
              <FormField
                id="password_confirmation"
                v-model="form.password_confirmation"
                label="Confirm password"
                type="password"
                autocomplete="new-password"
                required
              />
              <button class="btn btn-primary d-grid w-100" type="submit" :disabled="loading">
                {{ loading ? 'Please wait...' : 'Create account' }}
              </button>
            </form>

            <p class="text-center mt-3 mb-0">
              Already registered? <router-link to="/login">Sign in</router-link>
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
  name: 'RegisterView',
  components: { FormField },
  data() {
    return {
      roles: [
        { value: 'patient', text: 'Patient' },
        { value: 'doctor', text: 'Doctor' }
      ],
      genders: [
        { value: 'male', text: 'Male' },
        { value: 'female', text: 'Female' },
        { value: 'other', text: 'Other' }
      ],
      form: {
        role: 'patient',
        name: '',
        phone: '',
        gender: 'male',
        date_of_birth: '',
        bmdc_no: '',
        password: '',
        password_confirmation: ''
      },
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

      // Send only the field that belongs to the selected role.
      const data = { ...this.form }
      delete data[data.role === 'patient' ? 'bmdc_no' : 'date_of_birth']

      try {
        await this.$store.dispatch('register', data)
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