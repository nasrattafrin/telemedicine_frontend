<template>
  <div class="card">
    <div class="card-body text-center py-5">
      <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
      <p v-if="loading">Checking your payment...</p>

      <template v-else-if="payment">
        <i class="bx mb-3" :class="view.icon" style="font-size: 4rem"></i>
        <h4>{{ view.title }}</h4>
        <p>{{ view.text }}</p>
        <p class="text-muted">{{ payment.amount_bdt }} BDT | {{ payment.transaction_id }}</p>
      </template>

      <button v-if="!loading && (!payment || payment.status === 'initiated')" type="button" class="btn btn-primary me-2" @click="check">
        Check again
      </button>
      <router-link to="/patient/appointments" class="btn btn-outline-primary">My appointments</router-link>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'

export default {
  name: 'PaymentResultView',
  data() {
    return { payment: null, loading: true, message: '' }
  },
  computed: {
    view() {
      const { status, refund_bdt: refund } = this.payment
      if (status === 'paid' && refund !== null) {
        return {
          icon: 'bx-info-circle text-warning',
          title: 'Payment received, refund started',
          text: `This booking was changed or closed. A refund of ${refund} BDT was requested.`
        }
      }
      if (status === 'paid') {
        return { icon: 'bx-check-circle text-success', title: 'Payment successful', text: 'Your appointment is confirmed.' }
      }
      if (status === 'failed') {
        return {
          icon: 'bx-x-circle text-danger',
          title: 'Payment failed',
          text: 'You can try again from your appointments while the time is still held.'
        }
      }
      return {
        icon: 'bx-time text-warning',
        title: 'Payment not completed',
        text: 'If you have already paid, wait a moment and check again.'
      }
    }
  },
  created() {
    this.check()
  },
  methods: {
    async check() {
      this.loading = true
      this.message = ''
      try {
        const { data } = await api.post(`/patient/payments/${this.$route.params.transactionId}/check`)
        this.payment = data.data
      } catch (error) {
        this.message = readError(error).message
      } finally {
        this.loading = false
      }
    }
  }
}
</script>