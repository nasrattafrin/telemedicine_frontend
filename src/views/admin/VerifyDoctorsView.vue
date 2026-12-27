<template>
  <div>
    <div class="btn-group mb-4">
      <button
        v-for="item in ['pending', 'approved', 'rejected']"
        :key="item"
        type="button"
        class="btn text-capitalize"
        :class="item === status ? 'btn-primary' : 'btn-outline-primary'"
        @click="changeStatus(item)"
      >
        {{ item }}
      </button>
    </div>

    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <div v-if="loading" class="card card-body">Loading...</div>
    <div v-else-if="!doctors.length" class="card card-body">No {{ status }} doctors.</div>

    <template v-else>
      <div v-for="doctor in doctors" :key="doctor.id" class="card mb-4">
        <div class="card-body">
          <div class="d-flex justify-content-between flex-wrap">
            <div>
              <h5 class="mb-1">{{ doctor.name }}</h5>
              <div>BMDC: {{ doctor.bmdc_no }} | {{ doctor.phone }}</div>
              <div>{{ doctor.qualifications || 'No qualifications yet' }}</div>
              <div>{{ doctor.specialties.map((item) => item.name_en).join(', ') || 'No specialty yet' }}</div>
            </div>
            <div class="text-end">
              <StatusBadge :status="doctor.status" />
              <div class="mt-1">Profile {{ doctor.completion }}% complete</div>
              <div v-if="status === 'pending'" :class="{ 'text-danger': doctor.waiting_hours >= 48 }">
                Waiting {{ doctor.waiting_hours }} hours
              </div>
            </div>
          </div>

          <p v-if="doctor.rejection_reason" class="mt-3 mb-0">Reason: {{ doctor.rejection_reason }}</p>

          <hr />
          <div v-for="document in doctor.documents" :key="document.id" class="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span class="text-capitalize">{{ document.type.replace('_', ' ') }}</span>
            <StatusBadge :status="document.status" />
            <button type="button" class="btn btn-sm btn-outline-primary" @click="openFile(document)">View</button>
            <template v-if="status === 'pending'">
              <button
                v-if="document.status !== 'approved'"
                type="button"
                class="btn btn-sm btn-success"
                :disabled="busy"
                @click="review(document, 'approved')"
              >
                Accept
              </button>
              <button
                v-if="document.status !== 'rejected'"
                type="button"
                class="btn btn-sm btn-outline-danger"
                :disabled="busy"
                @click="review(document, 'rejected')"
              >
                Refuse
              </button>
            </template>
          </div>
          <p v-if="!doctor.documents.length" class="text-muted">No documents uploaded.</p>

          <div v-if="status === 'pending'" class="mt-3">
            <label :for="`reason-${doctor.id}`" class="form-label">Reason for rejection</label>
            <input
              :id="`reason-${doctor.id}`"
              v-model="reasons[doctor.id]"
              class="form-control mb-3"
              placeholder="Required only when you reject"
            />
            <button type="button" class="btn btn-success me-2" :disabled="busy || !canApprove(doctor)" @click="approve(doctor)">
              Approve doctor
            </button>
            <button
              type="button"
              class="btn btn-danger"
              :disabled="busy || (reasons[doctor.id] || '').trim().length < 10"
              @click="reject(doctor)"
            >
              Reject doctor
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import StatusBadge from '@/components/StatusBadge.vue'

export default {
  name: 'VerifyDoctorsView',
  components: { StatusBadge },
  data() {
    return {
      status: 'pending',
      doctors: [],
      reasons: {},
      message: '',
      loading: true,
      busy: false
    }
  },
  created() {
    this.load()
  },
  methods: {
    changeStatus(status) {
      this.status = status
      this.message = ''
      this.loading = true
      this.load()
    },
    async load() {
      const status = this.status
      try {
        const { data } = await api.get('/admin/doctors', { params: { status } })
        // Ignore an old answer if the tab changed meanwhile.
        if (status === this.status) this.doctors = data.data
      } catch (error) {
        this.message = readError(error).message
      } finally {
        this.loading = false
      }
    },
    canApprove(doctor) {
      return doctor.completion === 100 && doctor.documents.every((item) => item.status === 'approved')
    },
    async run(request) {
      this.busy = true
      this.message = ''
      try {
        await request()
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message || Object.values(fields)[0][0]
      }
      await this.load()
      this.busy = false
    },
    review(document, status) {
      this.run(() => api.patch(`/admin/documents/${document.id}`, { status }))
    },
    approve(doctor) {
      this.run(() => api.post(`/admin/doctors/${doctor.id}/approve`))
    },
    reject(doctor) {
      this.run(() => api.post(`/admin/doctors/${doctor.id}/reject`, { reason: this.reasons[doctor.id] }))
    },
    // The file is private, so it is requested with the login token.
    async openFile(document) {
      this.message = ''
      try {
        const { data } = await api.get(`/admin/documents/${document.id}/file`, { responseType: 'blob' })
        const url = URL.createObjectURL(data)
        window.open(url, '_blank')
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      } catch (error) {
        this.message = 'The file could not be opened.'
      }
    }
  }
}
</script>