<template>
  <div>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>

    <div class="card mb-4">
      <h5 class="card-header">Not sure which doctor you need?</h5>
      <div class="card-body">
        <div class="col-md-6">
          <FormField id="patient" v-model="patientId" label="Who is the patient?" :options="patientOptions" />
        </div>
        <div class="form-label">Symptoms (choose up to 5)</div>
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
        <div class="mt-3">
          <button type="button" class="btn btn-primary" :disabled="!symptomIds.length || !patientId" @click="matchSymptoms">
            Suggest a specialty
          </button>
        </div>

        <div v-if="result && result.emergency" class="alert alert-danger mt-3 mb-0" role="alert">
          <h5 class="alert-heading">This may be an emergency</h5>
          Do not wait for an online visit. Call 999 or go to the nearest hospital now.
        </div>
        <div v-else-if="result" class="mt-3">
          <p class="mb-2">This is a suggestion, not a diagnosis. Choose one to see doctors:</p>
          <button
            v-for="item in result.suggestions"
            :key="item.id"
            type="button"
            class="btn btn-outline-primary me-2 mb-2"
            :title="item.reason"
            @click="chooseSpecialty(item.id)"
          >
            {{ item.name }} <span v-if="item.match">({{ item.match }}% match)</span>
          </button>
        </div>
      </div>
    </div>

    <template v-if="!isEmergency">
      <div class="card mb-4">
        <div class="card-body">
          <form class="row align-items-end" @submit.prevent="search(1)">
            <div class="col-md-4"><FormField id="name" v-model="filters.name" label="Doctor name" /></div>
            <div class="col-md-4">
              <FormField id="specialty" v-model="filters.specialty_id" label="Specialty" :options="specialtyOptions" />
            </div>
            <div class="col-md-4"><FormField id="max_fee" v-model="filters.max_fee" label="Maximum fee (BDT)" type="number" min="0" /></div>
            <div class="col-md-4"><FormField id="language" v-model="filters.language" label="Language" :options="languages" /></div>
            <div class="col-md-4"><FormField id="gender" v-model="filters.gender" label="Doctor gender" :options="genders" /></div>
            <div class="col-md-4 mb-3"><button type="submit" class="btn btn-primary w-100">Search</button></div>
          </form>
        </div>
      </div>

      <p>{{ total }} doctor(s) found</p>
      <div class="row g-4">
        <div v-for="doctor in doctors" :key="doctor.id" class="col-md-6">
          <div class="card h-100">
            <div class="card-body">
              <h5 class="mb-1">{{ doctor.name }}</h5>
              <div>{{ doctor.qualifications }}</div>
              <span v-for="item in doctor.specialties" :key="item" class="badge bg-label-primary me-1 my-2">{{ item }}</span>
              <div>{{ doctor.experience_years }} years of experience | {{ doctor.languages.join(', ') }}</div>
              <div>Fee: {{ doctor.fee_bdt }} BDT | Free follow-up: {{ doctor.followup_days }} days</div>
              <div class="mt-2 fw-semibold" :class="doctor.next_slot ? 'text-success' : 'text-muted'">
                {{ doctor.next_slot ? `Next free time: ${formatTime(doctor.next_slot)}` : 'No free time right now' }}
              </div>
              <router-link
                v-if="doctor.next_slot"
                class="btn btn-primary btn-sm mt-3"
                :to="{ path: `/patient/book/${doctor.id}`, query: { patient: patientId, symptoms: symptomIds.join(',') } }"
                >
                Book appointment
                </router-link>
            </div>
          </div>
        </div>
      </div>

      <div v-if="lastPage > 1" class="mt-4">
        <button type="button" class="btn btn-outline-primary me-2" :disabled="page <= 1" @click="search(page - 1)">Previous</button>
        Page {{ page }} of {{ lastPage }}
        <button type="button" class="btn btn-outline-primary ms-2" :disabled="page >= lastPage" @click="search(page + 1)">Next</button>
      </div>
    </template>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import FormField from '@/components/FormField.vue'

const toOptions = (items, first) => [{ value: '', text: first }, ...items.map((item) => ({ value: item, text: item }))]

export default {
  name: 'FindDoctorsView',
  components: { FormField },
  data() {
    return {
      patients: [],
      symptoms: [],
      specialties: [],
      patientId: '',
      symptomIds: [],
      result: null,
      filters: { name: '', specialty_id: '', language: '', gender: '', max_fee: '' },
      doctors: [],
      total: 0,
      page: 1,
      lastPage: 1,
      message: '',
      languages: toOptions(['Bangla', 'English', 'Hindi'], 'Any'),
      genders: toOptions(['male', 'female', 'other'], 'Any')
    }
  },
  computed: {
    isEmergency() {
      return Boolean(this.result && this.result.emergency)
    },
    patientOptions() {
      return this.patients.map((item) => ({ value: String(item.id), text: `${item.name} (${item.relation})` }))
    },
    specialtyOptions() {
      return [{ value: '', text: 'All' }, ...this.specialties.map((item) => ({ value: String(item.id), text: item.name_en }))]
    }
  },
  watch: {
    // An old suggestion must not stay after the answers change.
    symptomIds() {
      this.result = null
    },
    patientId() {
      this.result = null
    }
  },
  async created() {
    try {
      const [patients, symptoms, specialties] = await Promise.all([
        api.get('/patient/profiles'),
        api.get('/symptoms'),
        api.get('/specialties')
      ])
      this.patients = patients.data.data
      this.symptoms = symptoms.data.data
      this.specialties = specialties.data.data
      if (this.patients.length) this.patientId = String(this.patients[0].id)
      await this.search(1)
    } catch (error) {
      this.message = readError(error).message
    }
  },
  methods: {
    showError(error) {
      const { message, fields } = readError(error)
      this.message = message || Object.values(fields)[0][0]
    },
    async matchSymptoms() {
      this.message = ''
      try {
        const { data } = await api.post('/patient/symptom-match', {
          patient_profile_id: this.patientId,
          symptom_ids: this.symptomIds
        })
        this.result = data.data
      } catch (error) {
        this.showError(error)
      }
    },
    chooseSpecialty(id) {
      this.filters.specialty_id = String(id)
      this.search(1)
    },
    async search(page) {
      this.message = ''
      try {
        const { data } = await api.get('/doctors', { params: { ...this.filters, page } })
        this.doctors = data.data
        this.total = data.total
        this.page = data.page
        this.lastPage = data.last_page
      } catch (error) {
        this.showError(error)
      }
    },
    formatTime(value) {
      return new Date(value).toLocaleString('en-GB', {
        timeZone: 'Asia/Dhaka',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    }
  }
}
</script>