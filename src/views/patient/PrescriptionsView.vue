<template>
  <div class="card">
    <h5 class="card-header">Prescriptions</h5>
    <div class="card-body">
      <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
      <p v-if="loading">Loading...</p>
      <p v-else-if="!items.length" class="text-muted mb-0">No prescriptions yet.</p>
      <div v-for="item in items" :key="item.id" class="d-flex justify-content-between align-items-center border-top py-3">
        <div>
          <strong>{{ item.patient.name }}</strong> | {{ item.doctor.name }}
          <div>{{ item.items.map((one) => one.medicine).join(', ') }}</div>
          <small class="text-muted">{{ formatDateTime(item.issued_at) }}</small>
        </div>
        <router-link :to="`/patient/prescription/${item.id}`" class="btn btn-sm btn-outline-primary">Open</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import { formatDateTime } from '@/time'

export default {
  name: 'PrescriptionsView',
  data() {
    return { items: [], loading: true, message: '' }
  },
  async created() {
    try {
      const { data } = await api.get('/patient/prescriptions')
      this.items = data.data
    } catch (error) {
      this.message = readError(error).message
    } finally {
      this.loading = false
    }
  },
  methods: { formatDateTime }
}
</script>