<template>
  <div>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>

    <div class="card mb-4">
      <div class="card-body">
        <h5 v-if="doctor" class="mb-1">{{ doctor.name }}</h5>
        <p v-if="doctor">{{ doctor.qualifications }} | Fee: {{ doctor.fee_bdt }} BDT</p>
        <SlotPicker ref="picker" v-model="slotId" :doctor-id="$route.params.doctorId" @doctor="doctor = $event" />
      </div>
    </div>

    <div class="card">
      <h5 class="card-header">About the visit</h5>
      <div class="card-body">
        <form @submit.prevent="book">
          <FormField id="patient" v-model="patientId" label="Who is the patient?" :options="patientOptions" :errors="fields.patient_profile_id" />

          <div class="mb-3">
            <div class="form-label">Symptoms (up to 5)</div>
            <div v-for="item in symptoms" :key="item.id" class="form-check form-check-inline">
              <input
                :id="`symptom-${item.id}`"
                v-model="symptomIds"
                class="form-check-input"
                type="checkbox"
                :value="item.id"
                :disabled="symptomIds.length >= 5 && !symptomIds.includes(item.id)"
              />
              <label :for="`symptom-${item.id}`" class="form-check-label">{{ item.name_en }}</label>
            </div>
          </div>

          <div v-if="hasEmergency" class="alert alert-danger" role="alert">
            This may be an emergency. Do not wait for an online visit. Call 999 or go to the nearest hospital now.
          </div>

          <FormField id="details" v-model="form.details" label="Describe the problem" :errors="fields.details" />
          <FormField
            id="duration"
            v-model="form.duration"
            label="How long have you had it?"
            placeholder="3 days"
            required
            :errors="fields.duration"
          />
          <FormField
            id="current_medicines"
            v-model="form.current_medicines"
            label="Medicines you take now (optional)"
            :errors="fields.current_medicines"
          />

          <p v-if="price" :class="price.free_followup ? 'text-success' : ''">
            {{ price.free_followup ? 'This is a free follow-up visit.' : `You will pay ${price.fee_bdt} BDT.` }}
          </p>
          <button type="submit" class="btn btn-primary" :disabled="!canBook">
            {{ busy ? 'Please wait...' : 'Book this time' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import FormField from '@/components/FormField.vue'
import SlotPicker from '@/components/SlotPicker.vue'

export default {
  name: 'BookingView',
  components: { FormField, SlotPicker },
  data() {
    return {
      doctor: null,
      slotId: null,
      patients: [],
      patientId: '',
      symptoms: [],
      symptomIds: [],
      form: { details: '', duration: '', current_medicines: '' },
      price: null,
      fields: {},
      message: '',
      busy: false
    }
  },
  computed: {
    patientOptions() {
      return this.patients.map((item) => ({ value: String(item.id), text: `${item.name} (${item.relation})` }))
    },
    hasEmergency() {
      return this.symptoms.some((item) => item.is_emergency && this.symptomIds.includes(item.id))
    },
    canBook() {
      const described = this.symptomIds.length > 0 || this.form.details.trim() !== ''
      return Boolean(this.slotId && this.patientId && described) && !this.hasEmergency && !this.busy
    }
  },
  watch: {
    slotId: 'loadPrice',
    patientId: 'loadPrice'
  },
  async created() {
    try {
      const [patients, symptoms] = await Promise.all([api.get('/patient/profiles'), api.get('/symptoms')])
      this.patients = patients.data.data
      this.symptoms = symptoms.data.data

      // Keep the choices from the Find Doctors page.
      const { patient, symptoms: chosen } = this.$route.query
      const known = this.patients.some((item) => String(item.id) === patient)
      this.patientId = known ? patient : String(this.patients[0].id)
      const ids = String(chosen || '').split(',').map(Number)
      this.symptomIds = this.symptoms.map((item) => item.id).filter((id) => ids.includes(id))
    } catch (error) {
      this.message = readError(error).message
    }
  },
  methods: {
    async loadPrice() {
      this.price = null
      if (!this.slotId || !this.patientId) return
      const params = { slot_id: this.slotId, patient_profile_id: this.patientId }
      try {
        const { data } = await api.get('/patient/booking-preview', { params })
        // Ignore an old answer if the choice changed meanwhile.
        if (params.slot_id === this.slotId && params.patient_profile_id === this.patientId) this.price = data.data
      } catch (error) {
        this.message = readError(error).message
      }
    },
    async book() {
      this.busy = true
      this.message = ''
      this.fields = {}
      try {
        await api.post('/patient/appointments', {
          ...this.form,
          slot_id: this.slotId,
          patient_profile_id: this.patientId,
          symptom_ids: this.symptomIds
        })
        this.$router.push('/patient/appointments')
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message
        this.fields = fields
        if (error.response && error.response.status === 409) this.$refs.picker.load()
      } finally {
        this.busy = false
      }
    }
  }
}
</script>