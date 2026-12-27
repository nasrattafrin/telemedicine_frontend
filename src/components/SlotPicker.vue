<template>
  <div>
    <div v-if="message" class="alert alert-danger" role="alert">{{ message }}</div>
    <p v-else-if="loading && !dates.length">Loading...</p>
    <p v-else-if="!dates.length" class="text-muted">This doctor has no free time right now.</p>

    <template v-else>
      <div class="form-label">Date</div>
      <div class="mb-3">
        <button
          v-for="item in dates"
          :key="item"
          type="button"
          class="btn btn-sm me-2 mb-2"
          :class="item === date ? 'btn-primary' : 'btn-outline-primary'"
          @click="load(item)"
        >
          {{ formatDate(item) }}
        </button>
      </div>

      <div class="form-label">Time</div>
      <button
        v-for="slot in slots"
        :key="slot.id"
        type="button"
        class="btn btn-sm me-2 mb-2"
        :class="slot.id === modelValue ? 'btn-success' : 'btn-outline-secondary'"
        @click="$emit('update:modelValue', slot.id)"
      >
        {{ formatTime(slot.starts_at) }}
      </button>
    </template>
  </div>
</template>

<script>
import api, { readError } from '@/api'
import { formatDate, formatTime } from '@/time'

export default {
  name: 'SlotPicker',
  props: {
    doctorId: { type: [Number, String], required: true },
    modelValue: { type: Number, default: null }
  },
  emits: ['update:modelValue', 'doctor'],
  data() {
    return { dates: [], date: '', slots: [], message: '', loading: false }
  },
  created() {
    this.load()
  },
  methods: {
    formatDate,
    formatTime,
    // The parent can call this again when a slot was taken by someone else.
    async load(date = this.date) {
      this.loading = true
      this.message = ''
      this.$emit('update:modelValue', null)
      try {
        const { data } = await api.get(`/doctors/${this.doctorId}/slots`, { params: { date: date || undefined } })
        this.dates = data.data.dates
        this.date = data.data.date
        this.slots = data.data.slots
        this.$emit('doctor', data.data.doctor)
      } catch (error) {
        this.message = readError(error).message
      } finally {
        this.loading = false
      }
    }
  }
}
</script>