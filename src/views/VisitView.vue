<template>
  <div>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <div v-if="success" class="alert alert-success" role="alert">{{ success }}</div>

    <div v-if="visit" class="row">
      <div :class="isDoctor ? 'col-xl-7' : 'col-12'">
        <div class="card mb-4">
          <div class="card-body d-flex justify-content-between align-items-start flex-wrap">
            <div>
              <h5 class="mb-1">{{ isDoctor ? visit.patient.name : visit.doctor.name }}</h5>
              <div v-if="isDoctor" class="text-capitalize">
                {{ visit.patient.gender }}, {{ visit.patient.age }} years, blood group {{ visit.patient.blood_group || 'not set' }}
              </div>
              <div v-if="visit.intake">Problem: {{ visit.intake.symptoms }} ({{ visit.intake.duration }})</div>
              <div v-if="visit.intake && visit.intake.current_medicines">Medicines: {{ visit.intake.current_medicines }}</div>
            </div>
            <StatusBadge :status="status" />
          </div>
        </div>
        <CallPanel v-if="isOpen" :visit-id="visit.id" :is-doctor="isDoctor" @status="status = $event" />
        <div v-else class="card card-body mb-4">
          <p>This visit is closed.</p>
          <router-link :to="appointmentsPath" class="btn btn-primary align-self-start">Appointments</router-link>
        </div>
      </div>

      <div v-if="isDoctor" class="col-xl-5">
        <div v-if="visit.allergies.length" class="alert alert-danger" role="alert">
          <strong>Allergies:</strong>
          <div v-for="item in visit.allergies" :key="item.id">
            {{ item.substance }} <span v-if="item.reaction">({{ item.reaction }})</span>
          </div>
        </div>
        <div v-else class="alert alert-info">No allergies recorded. Ask the patient.</div>

        <div v-if="status === 'confirmed'" class="card card-body mb-4">
          <p>Notes open when the patient joins.</p>
          <button type="button" class="btn btn-outline-danger" :disabled="busy" @click="patientAbsent">The patient did not come</button>
        </div>

        <template v-if="status === 'in_progress'">
          <div class="card mb-4">
            <h5 class="card-header">Notes</h5>
            <div class="card-body">
              <label for="diagnosis" class="form-label">Diagnosis</label>
              <textarea id="diagnosis" v-model="notes.diagnosis" class="form-control mb-3" rows="2"></textarea>
              <label for="notes" class="form-label">Private notes (the patient cannot see these)</label>
              <textarea id="notes" v-model="notes.notes" class="form-control mb-3" rows="3"></textarea>
              <label for="advice" class="form-label">Advice for the patient</label>
              <textarea id="advice" v-model="notes.advice" class="form-control mb-3" rows="2"></textarea>
              <button type="button" class="btn btn-primary" :disabled="busy" @click="saveNotes">Save notes</button>
            </div>
          </div>
          <PrescriptionEditor :visit-id="visit.id" />
          <button type="button" class="btn btn-success w-100 mb-4" :disabled="busy" @click="complete">Finish visit</button>
        </template>
      </div>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import CallPanel from '@/components/visit/CallPanel.vue'
import PrescriptionEditor from '@/components/visit/PrescriptionEditor.vue'
import StatusBadge from '@/components/StatusBadge.vue'

export default {
  name: 'VisitView',
  components: { CallPanel, PrescriptionEditor, StatusBadge },
  data() {
    return {
      visit: null,
      status: '',
      notes: { diagnosis: '', notes: '', advice: '' },
      message: '',
      success: '',
      busy: false
    }
  },
  computed: {
    isDoctor() {
      return this.$store.getters.role === 'doctor'
    },
    isOpen() {
      return ['confirmed', 'in_progress'].includes(this.status)
    },
    appointmentsPath() {
      return `${this.$store.getters.homePath}/appointments`
    },
    path() {
      return `/doctor/visits/${this.$route.params.id}`
    }
  },
  async created() {
    try {
      const { data } = await api.post(`/visits/${this.$route.params.id}/join`)
      this.visit = data.data
      this.status = data.data.status
      if (data.data.notes) {
        Object.keys(this.notes).forEach((key) => {
          this.notes[key] = data.data.notes[key] || ''
        })
      }
    } catch (error) {
      this.message = readError(error).message
    }
  },
  methods: {
    async run(request, success) {
      this.busy = true
      this.message = ''
      this.success = ''
      try {
        await request()
        this.success = success
        return true
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message || Object.values(fields)[0][0]
        window.scrollTo(0, 0)
        return false
      } finally {
        this.busy = false
      }
    },
    saveNotes() {
      return this.run(() => api.put(`${this.path}/notes`, this.notes), 'Notes saved.')
    },
    async complete() {
      if (!window.confirm('Finish this visit?')) return
      // Save the last changes first.
      if (!(await this.saveNotes())) return
      if (await this.run(() => api.post(`${this.path}/complete`), 'Visit completed.')) this.status = 'completed'
    },
    async patientAbsent() {
      if (!window.confirm('Close this visit because the patient did not come?')) return
      if (await this.run(() => api.post(`${this.path}/patient-absent`), 'Saved.')) this.status = 'patient_no_show'
    }
  }
}
</script>