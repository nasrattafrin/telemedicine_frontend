<template>
  <div>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <template v-if="item">
      <button type="button" class="btn btn-primary mb-4 no-print" @click="print">Print or save as PDF</button>
      <div class="card">
        <div class="card-body">
          <div v-if="item.status === 'replaced'" class="alert alert-danger">This version was replaced. Do not use it.</div>
          <div class="d-flex justify-content-between border-bottom pb-3 mb-3">
            <div>
              <h4 class="mb-1">{{ item.doctor.name }}</h4>
              <div>{{ item.doctor.qualifications }}</div>
              <div>BMDC: {{ item.doctor.bmdc_no }}</div>
            </div>
            <div class="text-center">
              <img v-if="qr" :src="qr" alt="QR code to verify this prescription" width="120" height="120" />
              <small class="d-block">Scan to verify</small>
            </div>
          </div>
          <p>
            <strong>{{ item.patient.name }}</strong>, {{ item.patient.gender }}, {{ item.patient.age }} years
            <span class="float-end">{{ formatDateTime(item.issued_at) }} (version {{ item.version }})</span>
          </p>
          <p v-if="item.diagnosis"><strong>Diagnosis:</strong> {{ item.diagnosis }}</p>
          <MedicineTable :items="item.items" />
          <p v-if="item.advice" class="mt-3"><strong>Advice:</strong> {{ item.advice }}</p>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import QRCode from 'qrcode'
import api, { readError } from '@/api'
import { formatDateTime } from '@/time'
import MedicineTable from '@/components/visit/MedicineTable.vue'

export default {
  name: 'PrescriptionView',
  components: { MedicineTable },
  data() {
    return { item: null, qr: '', message: '' }
  },
  async created() {
    try {
      const { data } = await api.get(`/prescriptions/${this.$route.params.id}`)
      this.item = data.data
      this.qr = await QRCode.toDataURL(`${window.location.origin}/verify/${this.item.verify_code}`, { width: 240 })
    } catch (error) {
      this.message = readError(error).message
    }
  },
  methods: {
    formatDateTime,
    print() {
      window.print()
    }
  }
}
</script>