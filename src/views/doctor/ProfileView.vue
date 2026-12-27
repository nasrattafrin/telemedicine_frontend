<template>
  <div v-if="!profile" class="card card-body">{{ message || 'Loading...' }}</div>

  <div v-else>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <div v-if="success" class="alert alert-success" role="alert">{{ success }}</div>

    <div class="card mb-4">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h5 class="mb-0">Verification</h5>
          <StatusBadge :status="profile.status" />
        </div>
        <p>{{ statusText }}</p>
        <div v-if="profile.rejection_reason" class="alert alert-warning">
          Reason: {{ profile.rejection_reason }}
        </div>
        <div class="progress mb-3">
          <div class="progress-bar" role="progressbar" :style="{ width: `${profile.completion}%` }">
            {{ profile.completion }}%
          </div>
        </div>
        <span v-for="item in profile.checklist" :key="item.label" class="me-3 d-inline-block">
          <i class="bx" :class="item.done ? 'bx-check-circle text-success' : 'bx-x-circle text-danger'"></i>
          {{ item.label }}
        </span>
        <div v-if="profile.status === 'rejected'" class="mt-3">
          <button type="button" class="btn btn-primary" :disabled="busy || profile.completion < 100" @click="submitAgain">
            Submit again
          </button>
        </div>
      </div>
    </div>

    <div class="card mb-4">
      <h5 class="card-header">Professional details</h5>
      <div class="card-body">
        <form @submit.prevent="save">
          <div class="row">
            <div class="col-md-6">
              <FormField id="bmdc_no" v-model="form.bmdc_no" label="BMDC number" required :errors="fields.bmdc_no" />
            </div>
            <div class="col-md-6">
              <FormField id="gender" v-model="form.gender" label="Gender" :options="genders" :errors="fields.gender" />
            </div>
            <div class="col-md-12">
              <FormField
                id="qualifications"
                v-model="form.qualifications"
                label="Qualifications"
                placeholder="MBBS, FCPS (Medicine)"
                required
                :errors="fields.qualifications"
              />
            </div>
            <div class="col-md-4">
              <FormField id="fee_bdt" v-model="form.fee_bdt" label="Fee (BDT)" type="number" required :errors="fields.fee_bdt" />
            </div>
            <div class="col-md-4">
              <FormField
                id="experience_years"
                v-model="form.experience_years"
                label="Experience (years)"
                type="number"
                required
                :errors="fields.experience_years"
              />
            </div>
            <div class="col-md-4">
              <FormField
                id="followup_days"
                v-model="form.followup_days"
                label="Free follow-up (days)"
                type="number"
                required
                :errors="fields.followup_days"
              />
            </div>
          </div>

          <div class="mb-3">
            <div class="form-label">Specialties (choose 1 to 3)</div>
            <div v-for="item in specialties" :key="item.id" class="form-check form-check-inline">
              <input :id="`specialty-${item.id}`" v-model="form.specialty_ids" class="form-check-input" type="checkbox" :value="item.id" />
              <label :for="`specialty-${item.id}`" class="form-check-label">{{ item.name_en }}</label>
            </div>
            <div v-if="fields.specialty_ids" class="text-danger small">{{ fields.specialty_ids[0] }}</div>
          </div>

          <div class="mb-3">
            <div class="form-label">Languages</div>
            <div v-for="item in languages" :key="item" class="form-check form-check-inline">
              <input :id="`language-${item}`" v-model="form.languages" class="form-check-input" type="checkbox" :value="item" />
              <label :for="`language-${item}`" class="form-check-label">{{ item }}</label>
            </div>
            <div v-if="fields.languages" class="text-danger small">{{ fields.languages[0] }}</div>
          </div>

          <p v-if="profile.status === 'approved'" class="text-warning">
            Changing your BMDC number, qualifications or specialties sends your profile back for review.
          </p>
          <button type="submit" class="btn btn-primary" :disabled="busy">Save</button>
        </form>
      </div>
    </div>

    <div class="card">
      <h5 class="card-header">Documents</h5>
      <div class="card-body">
        <p class="text-muted">PDF, JPG or PNG, up to 2 MB. A new file replaces the old one and is reviewed again.</p>
        <div v-if="fields.file" class="alert alert-danger">{{ fields.file[0] }}</div>
        <div v-for="item in documentTypes" :key="item.type" class="row align-items-center mb-3">
          <label :for="`file-${item.type}`" class="col-md-4">{{ item.label }}</label>
          <div class="col-md-2"><StatusBadge :status="documentStatus(item.type)" /></div>
          <div class="col-md-6">
            <input
              :id="`file-${item.type}`"
              class="form-control"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              :disabled="busy"
              @change="upload(item.type, $event)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import FormField from '@/components/FormField.vue'
import StatusBadge from '@/components/StatusBadge.vue'

export default {
  name: 'DoctorProfileView',
  components: { FormField, StatusBadge },
  data() {
    return {
      profile: null,
      form: {},
      specialties: [],
      fields: {},
      message: '',
      success: '',
      busy: false,
      languages: ['Bangla', 'English', 'Hindi'],
      genders: [
        { value: 'male', text: 'Male' },
        { value: 'female', text: 'Female' },
        { value: 'other', text: 'Other' }
      ],
      documentTypes: [
        { type: 'bmdc_certificate', label: 'BMDC certificate' },
        { type: 'degree', label: 'Degree certificate' },
        { type: 'identity', label: 'Identity document' }
      ]
    }
  },
  computed: {
    statusText() {
      if (this.profile.status === 'approved') return 'Your profile is verified.'
      if (this.profile.status === 'rejected') return 'Fix the problem below, then submit again.'
      return this.profile.completion === 100
        ? 'Your profile is in the review queue.'
        : 'Finish the checklist to enter the review queue.'
    }
  },
  async created() {
    try {
      const [specialties, profile] = await Promise.all([api.get('/specialties'), api.get('/doctor/profile')])
      this.specialties = specialties.data.data
      this.profile = profile.data.data
      this.fillForm()
    } catch (error) {
      this.message = readError(error).message
    }
  },
  methods: {
    fillForm() {
      const profile = this.profile
      this.form = {
        bmdc_no: profile.bmdc_no,
        gender: profile.gender || 'male',
        qualifications: profile.qualifications || '',
        fee_bdt: profile.fee_bdt ? String(profile.fee_bdt) : '',
        experience_years: String(profile.experience_years),
        followup_days: String(profile.followup_days),
        languages: [...profile.languages],
        specialty_ids: profile.specialties.map((item) => item.id)
      }
    },
    documentStatus(type) {
      const found = this.profile.documents.find((item) => item.type === type)
      return found ? found.status : 'missing'
    },
    // Runs one request and shows its result.
    async run(request, success) {
      this.busy = true
      this.message = ''
      this.success = ''
      this.fields = {}
      try {
        const { data } = await request()
        this.profile = data.data
        this.success = success
        return true
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message
        this.fields = fields
        return false
      } finally {
        this.busy = false
      }
    },
    async save() {
      const saved = await this.run(() => api.put('/doctor/profile', this.form), 'Profile saved.')
      if (saved) this.fillForm()
    },
    async upload(type, event) {
      const input = event.target
      if (!input.files.length) return
      const body = new FormData()
      body.append('type', type)
      body.append('file', input.files[0])
      await this.run(() => api.post('/doctor/documents', body), 'Document uploaded.')
      input.value = ''
    },
    submitAgain() {
      this.run(() => api.post('/doctor/profile/submit'), 'Your profile is back in the review queue.')
    }
  }
}
</script>