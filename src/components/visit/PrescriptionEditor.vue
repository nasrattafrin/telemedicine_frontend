<template>
  <div class="card mb-4">
    <h5 class="card-header">Prescription</h5>
    <div class="card-body">
      <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
      <div v-if="issued" class="alert alert-success">
        Version {{ issued.version }} issued.
        <router-link :to="`/doctor/prescription/${issued.id}`" target="_blank">Open</router-link>
        A correction below creates a new version.
      </div>

      <label for="medicine-search" class="form-label">Add a medicine</label>
      <input id="medicine-search" v-model="search" class="form-control" placeholder="Brand or generic name" autocomplete="off" />
      <div class="list-group mb-3">
        <button v-for="item in found" :key="item.id" type="button" class="list-group-item list-group-item-action" @click="add(item)">
          {{ item.brand_name }} {{ item.strength }} <small class="text-muted">{{ item.generic_name }}, {{ item.form }}</small>
        </button>
      </div>

      <div v-for="(item, index) in items" :key="item.medicine_id" class="border rounded p-3 mb-3">
        <div class="d-flex justify-content-between mb-2">
          <strong>{{ item.name }}</strong>
          <button type="button" class="btn btn-sm btn-outline-danger" @click="items.splice(index, 1)">Remove</button>
        </div>
        <div class="row">
          <div class="col-6"><FormField :id="`dose-${index}`" v-model="item.dose" label="Dose" placeholder="1 tablet" /></div>
          <div class="col-6">
            <FormField :id="`frequency-${index}`" v-model="item.frequency" label="Morning+Noon+Night" placeholder="1+0+1" />
          </div>
          <div class="col-6"><FormField :id="`days-${index}`" v-model="item.duration_days" label="Days" type="number" min="1" /></div>
          <div class="col-6"><FormField :id="`note-${index}`" v-model="item.instructions" label="Note" placeholder="After food" /></div>
        </div>
      </div>

      <div v-if="warnings.length" class="alert alert-danger" role="alert">
        <strong>Check these before you continue:</strong>
        <ul class="mb-2">
          <li v-for="item in warnings" :key="item">{{ item }}</li>
        </ul>
        <button type="button" class="btn btn-sm btn-danger" :disabled="busy" @click="issue(true)">I reviewed this. Issue anyway</button>
      </div>

      <button v-else type="button" class="btn btn-primary" :disabled="busy || !ready" @click="issue(false)">Check and issue</button>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import FormField from '@/components/FormField.vue'

export default {
  name: 'PrescriptionEditor',
  components: { FormField },
  props: { visitId: { type: [Number, String], required: true } },
  data() {
    return { search: '', found: [], items: [], warnings: [], issued: null, message: '', busy: false }
  },
  computed: {
    ready() {
      return this.items.length > 0 && this.items.every((item) => item.dose && item.frequency && item.duration_days)
    }
  },
  watch: {
    search() {
      clearTimeout(this.timer)
      this.found = []
      if (this.search.trim().length >= 2) this.timer = setTimeout(this.findMedicines, 300)
    },
    // Any change needs a new safety check.
    items: {
      deep: true,
      handler() {
        this.warnings = []
      }
    }
  },
  beforeUnmount() {
    clearTimeout(this.timer)
  },
  methods: {
    async findMedicines() {
      const search = this.search.trim()
      try {
        const { data } = await api.get('/doctor/medicines', { params: { search } })
        if (search === this.search.trim()) this.found = data.data
      } catch (error) {
        this.message = readError(error).message
      }
    },
    add(medicine) {
      if (!this.items.some((item) => item.medicine_id === medicine.id)) {
        this.items.push({
          medicine_id: medicine.id,
          name: `${medicine.brand_name} ${medicine.strength} (${medicine.generic_name})`,
          dose: '',
          frequency: '',
          duration_days: '',
          instructions: ''
        })
      }
      this.search = ''
    },
    async issue(confirmed) {
      this.busy = true
      this.message = ''
      try {
        const { data } = await api.post(`/doctor/visits/${this.visitId}/prescriptions`, { confirmed, items: this.items })
        this.warnings = data.data.prescription ? [] : data.data.warnings
        if (data.data.prescription) this.issued = data.data.prescription
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message || Object.values(fields)[0][0]
      } finally {
        this.busy = false
      }
    }
  }
}
</script>