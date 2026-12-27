import { createWebHistory, createRouter } from 'vue-router'
import store from './store'
import menu from './menu'
import DashboardLayout from './layouts/DashboardLayout.vue'
import HomeView from './views/HomeView.vue'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import DashboardView from './views/DashboardView.vue'
import ComingSoonView from './views/ComingSoonView.vue'
import FamilyView from './views/patient/FamilyView.vue'
import DoctorProfileView from './views/doctor/ProfileView.vue'
import VerifyDoctorsView from './views/admin/VerifyDoctorsView.vue'
import FindDoctorsView from './views/patient/FindDoctorsView.vue'
import ScheduleView from './views/doctor/ScheduleView.vue'
import AppointmentsView from './views/AppointmentsView.vue'
import BookingView from './views/patient/BookingView.vue'

// Add each finished page here.
const pages = {
  '/patient': DashboardView,
  '/doctor': DashboardView,
  '/admin': DashboardView,
  '/patient/family': FamilyView,
  '/doctor/profile': DoctorProfileView,
  '/admin/verify-doctors': VerifyDoctorsView,
  '/patient/doctors': FindDoctorsView,
  '/doctor/schedule': ScheduleView,
  '/patient/appointments': AppointmentsView,
'/doctor/appointments': AppointmentsView,
}

// Creates the routes of one panel from its menu.
// Pages that are not in the menu.
const extraPages = {
  patient: [{ path: '/patient/book/:doctorId', component: BookingView, meta: { title: 'Book Appointment' } }]
}

// Creates the routes of one panel from its menu.
function panel(role) {
  return {
    path: `/${role}`,
    component: DashboardLayout,
    meta: { role },
    children: [
      ...menu[role].map((item) => ({
        path: item.to,
        component: pages[item.to] || ComingSoonView,
        meta: { title: item.title }
      })),
      ...(extraPages[role] || [])
    ]
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', component: RegisterView, meta: { guestOnly: true } },
    panel('patient'),
    panel('doctor'),
    panel('admin'),
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

// Laravel must also check the role on every API request.
router.beforeEach((to) => {
  const { isLoggedIn, role, homePath } = store.getters
  if (to.meta.guestOnly && isLoggedIn) return homePath
  if (to.meta.role && !isLoggedIn) return '/login'
  if (to.meta.role && to.meta.role !== role) return homePath
})

export default router