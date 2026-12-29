<template>
  <div>
    <div class="btn-group mb-4">
      <button
        v-for="item in ['requested', 'failed', 'processed']"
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
    <div v-else-if="!refunds.length" class="card card-body">No {{ status }} refunds.</div>

    <template v-else>
      <div v-for="item in refunds" :key="item.id" class="card mb-3">
        <div class="card-body d-flex justify-content-between flex-wrap gap-3">
          <div>
            <h5 class="mb-1">{{ item.amount_bdt }} BDT <small class="text-muted">of {{ item.paid_bdt }} BDT</small></h5>
            <div>{{ item.name }} | {{ item.phone }}</div>
            <div>{{ item.reason }}</div>
            <small class="text-muted">{{ item.gateway }} | {{ item.transaction_id }} | {{ formatDateTime(item.created_at) }}</small>
          </div>
          <div class="text-end">
            <StatusBadge :status="item.status" />
            <div v-if="status !== 'processed'" class="mt-3">
              <button type="button" class="btn btn-sm btn-primary me-2" :disabled="busy" @click="process(item, 'gateway')">
                Refund by gateway
              </button>
              <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="busy" @click="process(item, 'manual')">
                Already paid by hand
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import { formatDateTime } from '@/time'
import StatusBadge from '@/components/StatusBadge.vue'

export default {
  name: 'RefundsView',
  components: { StatusBadge },
  data() {
    return { status: 'requested', refunds: [], message: '', loading: true, busy: false }
  },
  created() {
    this.load()
  },
  methods: {
    formatDateTime,
    changeStatus(status) {
      this.status = status
      this.message = ''
      this.loading = true
      this.load()
    },
    async load() {
      const status = this.status
      try {
        const { data } = await api.get('/admin/refunds', { params: { status } })
        if (status === this.status) this.refunds = data.data
      } catch (error) {
        this.message = readError(error).message
      } finally {
        this.loading = false
      }
    },
    async process(item, method) {
      const question =
        method === 'manual'
          ? `Did you already return ${item.amount_bdt} BDT to ${item.name}?`
          : `Refund ${item.amount_bdt} BDT to ${item.name}?`
      if (!window.confirm(question)) return
      this.busy = true
      this.message = ''
      try {
        await api.post(`/admin/refunds/${item.id}/process`, { method })
      } catch (error) {
        this.message = readError(error).message
      }
      await this.load()
      this.busy = false
    }
  }
}
</script>