<template>
  <main class="container-xxl py-5" style="max-width: 800px">
    <h3 class="mb-4"><i class="bx bx-plus-medical app-brand-icon"></i> Prescription check</h3>
    <div class="card">
      <div class="card-body">
        <p v-if="loading">Checking...</p>
        <div v-else-if="!item" class="alert alert-danger mb-0" role="alert">
          {{ message || 'This prescription was not found. Do not accept it.' }}
        </div>
        <template v-else>
          <div class="alert" :class="item.status === 'active' ? 'alert-success' : 'alert-danger'" role="alert">
            {{ item.status === 'active' ? 'Genuine. This is the latest version.' : 'Not valid. The doctor replaced this version.' }}
          </div>
          <p>
            <strong>{{ item.doctor.name }}</strong>, BMDC {{ item.doctor.bmdc_no }}<br />
            Patient: {{ item.patient }} | {{ formatDateTime(item.issued_at) }} | Version {{ item.version }}
          </p>
          <MedicineTable v-if="item.status === 'active'" :items="item.items" />
        </template>
      </div>
    </div>
  </main>
</template>

<script>
import api, { readError } from '@/api'
import { formatDateTime } from '@/time'
import MedicineTable from '@/components/visit/MedicineTable.vue'

export default {
  name: 'VerifyView',
  components: { MedicineTable },
  data() {
    return { item: null, loading: true, message: '' }
  },
  async created() {
    try {
      const { data } = await api.get(`/verify/${encodeURIComponent(this.$route.params.code)}`)
      this.item = data.data
    } catch (error) {
      const notFound = error.response && error.response.status === 404
      this.message = notFound ? '' : readError(error).message
    } finally {
      this.loading = false
    }
  },
  methods: { formatDateTime }
}
</script>