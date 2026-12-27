<template>
  <div v-if="!info" class="card card-body">{{ message || 'Loading...' }}</div>

  <div v-else>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <div v-if="!info.verified" class="alert alert-warning">
      Your profile must be verified before you can change your schedule.
    </div>

    <div class="row g-4 mb-4">
      <div v-for="card in cards" :key="card.title" class="col-md-4">
        <div class="card card-body">
          <span class="text-muted">{{ card.title }}</span>
          <h4 class="mb-0">{{ card.value }}</h4>
        </div>
      </div>
    </div>

    <div class="card mb-4">
      <h5 class="card-header">Weekly schedule</h5>
      <div class="card-body">
        <form class="row align-items-end" @submit.prevent="addSchedule">
          <div class="col-md-3"><FormField id="weekday" v-model="schedule.weekday" label="Day" :options="days" /></div>
          <div class="col-md-2">
            <FormField id="start_time" v-model="schedule.start_time" label="From" type="time" required :errors="fields.start_time" />
          </div>
          <div class="col-md-2">
            <FormField id="end_time" v-model="schedule.end_time" label="To" type="time" required :errors="fields.end_time" />
          </div>
          <div class="col-md-3"><FormField id="slot_minutes" v-model="schedule.slot_minutes" label="Visit length" :options="lengths" /></div>
          <div class="col-md-2 mb-3">
            <button type="submit" class="btn btn-primary w-100" :disabled="busy || !info.verified">Add</button>
          </div>
        </form>

        <p v-if="!info.schedules.length" class="text-muted mb-0">No schedule yet.</p>
        <div v-for="item in info.schedules" :key="item.id" class="d-flex justify-content-between align-items-center border-top py-2">
          <span>
            <strong>{{ days[item.weekday].text }}</strong>
            {{ item.start_time.slice(0, 5) }} to {{ item.end_time.slice(0, 5) }}, {{ item.slot_minutes }} minutes each
          </span>
          <button type="button" class="btn btn-sm btn-outline-danger" :disabled="busy || !info.verified" @click="remove('schedule', item)">
            Remove
          </button>
        </div>
      </div>
    </div>

    <div class="card">
      <h5 class="card-header">Leave and extra days</h5>
      <div class="card-body">
        <p class="text-muted">For a full day of leave, keep both times empty.</p>
        <form class="row align-items-end" @submit.prevent="addException">
          <div class="col-md-3"><FormField id="type" v-model="exception.type" label="Type" :options="types" /></div>
          <div class="col-md-3">
            <FormField id="date" v-model="exception.date" label="Date" type="date" required :errors="exceptionFields.date" />
          </div>
          <div class="col-md-2">
            <FormField id="extra_start" v-model="exception.start_time" label="From" type="time" :errors="exceptionFields.start_time" />
          </div>
          <div class="col-md-2">
            <FormField id="extra_end" v-model="exception.end_time" label="To" type="time" :errors="exceptionFields.end_time" />
          </div>
          <div class="col-md-2 mb-3">
            <button type="submit" class="btn btn-primary w-100" :disabled="busy || !info.verified">Add</button>
          </div>
        </form>

        <div v-for="item in info.exceptions" :key="item.id" class="d-flex justify-content-between align-items-center border-top py-2">
          <span>
            <span class="badge me-2" :class="item.type === 'leave' ? 'bg-label-danger' : 'bg-label-success'">{{ item.type }}</span>
            {{ item.date }}
            {{ item.start_time ? `${item.start_time.slice(0, 5)} to ${item.end_time.slice(0, 5)}` : 'Full day' }}
          </span>
          <button type="button" class="btn btn-sm btn-outline-danger" :disabled="busy || !info.verified" @click="remove('exceptions', item)">
            Remove
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import FormField from '@/components/FormField.vue'

const emptyException = () => ({ type: 'leave', date: '', start_time: '', end_time: '' })

export default {
  name: 'ScheduleView',
  components: { FormField },
  data() {
    return {
      info: null,
      schedule: { weekday: '0', start_time: '', end_time: '', slot_minutes: '15' },
      exception: emptyException(),
      fields: {},
      exceptionFields: {},
      message: '',
      busy: false,
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((text, index) => ({
        value: String(index),
        text
      })),
      lengths: ['10', '15', '20', '30'].map((value) => ({ value, text: `${value} minutes` })),
      types: [
        { value: 'leave', text: 'Leave' },
        { value: 'extra', text: 'Extra time' }
      ]
    }
  },
  computed: {
    cards() {
      return [
        { title: 'Open slots (30 days)', value: this.info.open_slots },
        { title: 'Booked slots', value: this.info.booked_slots },
        { title: 'Possible earning if all are booked', value: `${this.info.possible_earning_bdt} BDT` }
      ]
    }
  },
  created() {
    this.run(() => api.get('/doctor/schedule'))
  },
  methods: {
    async run(request, fieldsKey = 'fields') {
      this.busy = true
      this.message = ''
      this.fields = {}
      this.exceptionFields = {}
      try {
        const { data } = await request()
        this.info = data.data
        return true
      } catch (error) {
        const { message, fields } = readError(error)
        this.message = message
        this[fieldsKey] = fields
        return false
      } finally {
        this.busy = false
      }
    },
    async addSchedule() {
      const saved = await this.run(() => api.post('/doctor/schedule', this.schedule))
      if (saved) this.schedule = { ...this.schedule, start_time: '', end_time: '' }
    },
    async addException() {
      const saved = await this.run(() => api.post('/doctor/exceptions', this.exception), 'exceptionFields')
      if (saved) this.exception = emptyException()
    },
    remove(path, item) {
      if (!window.confirm('Remove this time? Booked visits will stay.')) return
      this.run(() => api.delete(`/doctor/${path}/${item.id}`))
    }
  }
}
</script>