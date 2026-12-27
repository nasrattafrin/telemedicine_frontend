export default {
  patient: [
    { title: 'Dashboard', icon: 'bx-home-circle', to: '/patient' },
    { title: 'Find Doctors', icon: 'bx-search-alt', to: '/patient/doctors' },
    { title: 'Appointments', icon: 'bx-calendar', to: '/patient/appointments' },
    { title: 'Prescriptions', icon: 'bx-file', to: '/patient/prescriptions' },
    { title: 'Family Members', icon: 'bx-group', to: '/patient/family' },
    { title: 'Health Timeline', icon: 'bx-pulse', to: '/patient/timeline' },
    { title: 'Emergency Card', icon: 'bx-id-card', to: '/patient/emergency-card' }
  ],
  doctor: [
    { title: 'Dashboard', icon: 'bx-home-circle', to: '/doctor' },
    { title: 'My Profile', icon: 'bx-user', to: '/doctor/profile' },
    { title: 'Appointments', icon: 'bx-calendar-check', to: '/doctor/appointments' },
    { title: 'Schedule', icon: 'bx-time', to: '/doctor/schedule' },
    { title: 'Earnings', icon: 'bx-wallet', to: '/doctor/earnings' }
  ],
  admin: [
    { title: 'Dashboard', icon: 'bx-home-circle', to: '/admin' },
    { title: 'Verify Doctors', icon: 'bx-user-check', to: '/admin/verify-doctors' },
    { title: 'Refunds', icon: 'bx-undo', to: '/admin/refunds' },
    { title: 'Specialties', icon: 'bx-category', to: '/admin/specialties' },
    { title: 'Medicines', icon: 'bx-capsule', to: '/admin/medicines' },
    { title: 'Reports', icon: 'bx-bar-chart-alt-2', to: '/admin/reports' }
  ]
}