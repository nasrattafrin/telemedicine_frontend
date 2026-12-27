<template>
  <div class="row g-4">
    <div v-for="card in cards" :key="card.title" class="col-sm-6 col-xl-4">
      <div class="card h-100">
        <div class="card-body d-flex align-items-center gap-3">
          <div class="avatar flex-shrink-0">
            <span class="avatar-initial rounded" :class="`bg-label-${card.color}`">
              <i class="bx" :class="card.icon"></i>
            </span>
          </div>
          <div>
            <span class="d-block text-muted">{{ card.title }}</span>
            <h4 class="mb-0">{{ card.value }}</h4>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// Sample data. Replace it with data from the Laravel API.
const cardsByRole = {
  patient: [
    { title: 'Upcoming visits', value: 2, icon: 'bx-calendar', color: 'primary' },
    { title: 'Prescriptions', value: 5, icon: 'bx-file', color: 'success' },
    { title: 'Family members', value: 3, icon: 'bx-group', color: 'info' }
  ],
  doctor: [
    { title: 'Visits today', value: 6, icon: 'bx-calendar-check', color: 'primary' },
    { title: 'Completed', value: 2, icon: 'bx-check-circle', color: 'success' },
    { title: 'Earnings (BDT)', value: 1700, icon: 'bx-wallet', color: 'warning' }
  ],
  admin: [
    { title: 'Patients', value: 120, icon: 'bx-user', color: 'primary' },
    { title: 'Verified doctors', value: 18, icon: 'bx-user-check', color: 'success' },
    { title: 'Pending doctors', value: 2, icon: 'bx-time', color: 'warning' }
  ]
}

export default {
  name: 'DashboardView',
  computed: {
    cards() {
      return cardsByRole[this.$store.getters.role] || []
    }
  }
}
</script>