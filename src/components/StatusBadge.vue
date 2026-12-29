<template>
  <span class="badge" :class="`bg-label-${color}`">{{ status.replace(/_/g, ' ') }}</span>
</template>

<script>
const colors = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  missing: 'secondary',
  pending_payment: 'warning',
  confirmed: 'info',
  in_progress: 'primary',
  completed: 'success',
  cancelled: 'danger',
  expired: 'secondary',
  requested: 'warning',
  processed: 'success',
  failed: 'danger',
  patient_no_show: 'danger',
  doctor_no_show: 'danger'
}

export default {
  name: 'StatusBadge',
  props: { status: { type: String, required: true } },
  computed: {
    color() {
      return colors[this.status] || 'secondary'
    }
  }
}
</script>