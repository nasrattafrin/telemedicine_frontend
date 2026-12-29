<template>
  <div class="card">
    <div class="card-body text-center py-5">
      <span class="badge bg-label-warning mb-3">Demo only. No real money.</span>
      <h4>Demo payment</h4>
      <p>Choose the result that you want to test.</p>
      <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
      <button type="button" class="btn btn-success me-2" :disabled="busy" @click="finish('paid')">Payment works</button>
      <button type="button" class="btn btn-outline-danger" :disabled="busy" @click="finish('failed')">Payment fails</button>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'

export default {
  name: 'DemoPaymentView',
  data() {
    return { busy: false, message: '' }
  },
  methods: {
    async finish(result) {
      const id = this.$route.params.transactionId
      this.busy = true
      this.message = ''
      try {
        await api.post(`/patient/payments/${id}/demo`, { result })
        this.$router.push(`/patient/payment/${id}`)
      } catch (error) {
        this.message = readError(error).message
        this.busy = false
      }
    }
  }
}
</script>