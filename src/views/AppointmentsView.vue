<template>
  <div>
    <div class="btn-group mb-4">
      <button
        v-for="item in ['upcoming', 'past']"
        :key="item"
        type="button"
        class="btn text-capitalize"
        :class="item === when ? 'btn-primary' : 'btn-outline-primary'"
        @click="changeTab(item)"
      >
        {{ item }}
      </button>
    </div>

    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <div v-if="loading" class="card card-body">Loading...</div>
    <div v-else-if="!items.length" class="card card-body">No {{ when }} appointments.</div>

    <template v-else>
      <div v-for="item in items" :key="item.id" class="card mb-4">
        <div class="card-body">
          <div class="d-flex justify-content-between flex-wrap">
            <div>
              <h5 class="mb-1">{{ isDoctor ? item.patient.name : item.doctor.name }}</h5>
              <div class="fw-semibold">{{ formatDateTime(item.starts_at) }} to {{ formatTime(item.ends_at) }}</div>
              <div v-if="isDoctor" class="text-capitalize">
                {{ item.patient.gender }}, {{ item.patient.age }} years, blood group {{ item.patient.blood_group || 'not set' }}
              </div>
              <div v-else>Patient: {{ item.patient.name }}</div>
            </div>
            <div class="text-end">
              <StatusBadge :status="item.status" />
              <div class="mt-1">{{ item.type === 'followup' ? 'Free follow-up' : `${item.fee_bdt} BDT` }}</div>
            </div>
          </div>

          <div v-if="item.held_until" class="alert alert-warning mt-3 mb-0">
              This time is held for you. Pay within {{ timeLeft(item.held_until) }}.
              <button type="button" class="btn btn-sm btn-primary ms-2" :disabled="busy" @click="pay(item)">
                Pay {{ item.fee_bdt }} BDT
              </button>
          </div>
          <div v-if="item.refund" class="mt-3">
            Refund: {{ item.refund.amount_bdt }} BDT <StatusBadge :status="item.refund.status" />
          </div>
          <div v-if="offers[item.id]" class="alert alert-success mt-3 mb-0">
              <strong>An earlier time is free.</strong> The first patient to accept gets it. No extra fee.
              <div class="mt-2">
                <button
                  v-for="slot in offers[item.id]"
                  :key="slot.id"
                  type="button"
                  class="btn btn-sm btn-success me-2 mb-1"
                  :disabled="busy"
                  @click="takeEarlier(item, slot)"
                >
                  {{ formatDateTime(slot.starts_at) }}
                </button>
              </div>
            </div>

          <div v-if="item.intake" class="mt-3">
            <div><strong>Problem:</strong> {{ item.intake.symptoms }} ({{ item.intake.duration }})</div>
            <div v-if="item.intake.current_medicines"><strong>Medicines:</strong> {{ item.intake.current_medicines }}</div>
          </div>

          <details class="mt-3">
            <summary>History</summary>
            <div v-for="log in item.history" :key="log.id" class="small">
              {{ formatDateTime(log.created_at) }}: {{ log.reason }}
            </div>
          </details>

          <div v-if="movingId === item.id" class="border-top mt-3 pt-3">
            <SlotPicker v-model="newSlotId" :doctor-id="item.doctor.id" />
            <button type="button" class="btn btn-primary mt-2" :disabled="busy || !newSlotId" @click="reschedule(item)">
              Move to this time
            </button>
          </div>

          <div class="mt-3">
            <router-link v-if="item.can_join" :to="`${$store.getters.homePath}/visit/${item.id}`" class="btn btn-sm btn-success me-2">
              Join visit
            </router-link>
            <router-link
              v-if="item.prescription_id"
              :to="`${$store.getters.homePath}/prescription/${item.prescription_id}`"
              class="btn btn-sm btn-outline-primary me-2"
            >
              Prescription
            </router-link>
            <button
              v-if="!isDoctor && item.can_reschedule"
              type="button"
              class="btn btn-sm btn-outline-primary me-2"
              @click="toggleMove(item)"
            >
              {{ movingId === item.id ? 'Close' : 'Reschedule' }}
            </button>
            <button v-if="item.can_cancel" type="button" class="btn btn-sm btn-outline-danger" :disabled="busy" @click="cancel(item)">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import { formatDateTime, formatTime } from '@/time'
import SlotPicker from '@/components/SlotPicker.vue'
import StatusBadge from '@/components/StatusBadge.vue'

export default {
  name: 'AppointmentsView',
  components: { SlotPicker, StatusBadge },
  data() {
    return {
      when: 'upcoming',
      items: [],
      offers: {},
      message: '',
      loading: true,
      busy: false,
      movingId: null,
      newSlotId: null,
      now: Date.now(),
      timer: null,
      offerTimer: null
    }
  },
  computed: {
    // The patient and the doctor use the same page.
    isDoctor() {
      return this.$store.getters.role === 'doctor'
    },
    path() {
      return this.isDoctor ? '/doctor/appointments' : '/patient/appointments'
    }
  },
  created() {
    this.load()
    this.timer = setInterval(this.tick, 1000)
    // Look for new offers every 30 seconds.
    this.offerTimer = setInterval(this.loadOffers, 30000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
    clearInterval(this.offerTimer)
  },
  methods: {
    formatDateTime,
    formatTime,
    tick() {
      const before = this.now
      this.now = Date.now()
      // Load again at the moment a held time runs out.
      const ended = this.items.some((item) => {
        const end = item.held_until ? new Date(item.held_until).getTime() : 0
        return end > before && end <= this.now
      })
      if (ended) setTimeout(this.load, 1500)
    },
    timeLeft(value) {
      const seconds = Math.max(0, Math.floor((new Date(value).getTime() - this.now) / 1000))
      return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
    },
    changeTab(when) {
      this.when = when
      this.message = ''
      this.movingId = null
      this.loading = true
      this.load()
    },
    async load() {
      const when = this.when
      try {
        const { data } = await api.get(this.path, { params: { when } })
        if (when === this.when) this.items = data.data
        await this.loadOffers()
      } catch (error) {
        this.message = readError(error).message
      } finally {
        this.loading = false
      }
    },
    async loadOffers() {
      if (this.isDoctor || this.when !== 'upcoming') return
      try {
        const { data } = await api.get(`${this.path}/earlier-slots`)
        this.offers = Object.fromEntries(data.data.map((offer) => [offer.appointment_id, offer.slots]))
      } catch (error) {
        // The page still works without offers.
        this.offers = {}
      }
    },
    takeEarlier(item, slot) {
      const warning = slot.refund_percent < 100 ? ' It starts soon, so a later cancellation gives only a 50% refund.' : ''
      if (!window.confirm(`Move this visit to ${formatDateTime(slot.starts_at)}?${warning}`)) return
      this.run(() => api.post(`${this.path}/${item.id}/earlier-slot`, { slot_id: slot.id }))
    },
    toggleMove(item) {
      this.movingId = this.movingId === item.id ? null : item.id
      this.newSlotId = null
    },
    async run(request) {
      this.busy = true
      this.message = ''
      try {
        await request()
        this.movingId = null
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message || Object.values(fields)[0][0]
      }
      await this.load()
      this.busy = false
    },
    async pay(item) {
      this.busy = true
      this.message = ''
      try {
        const { data } = await api.post(`${this.path}/${item.id}/pay`)
        // Leave this site and open the payment page.
        window.location.href = data.url
      } catch (error) {
        this.message = readError(error).message
        await this.load()
        this.busy = false
      }
    },
    reschedule(item) {
      this.run(() => api.post(`${this.path}/${item.id}/reschedule`, { slot_id: this.newSlotId }))
    },
    cancel(item) {
      if (this.isDoctor) {
        const reason = window.prompt('Why are you cancelling? The patient will see this.')
        if (reason) this.run(() => api.post(`${this.path}/${item.id}/cancel`, { reason }))
        return
      }
      const refund = item.refund_percent === null ? '' : ` Your refund will be ${item.refund_percent}%.`
      if (window.confirm(`Cancel this appointment?${refund}`)) {
        this.run(() => api.post(`${this.path}/${item.id}/cancel`))
      }
    }
  }
}
</script>