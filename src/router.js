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
import DemoPaymentView from './views/patient/DemoPaymentView.vue'
import PaymentResultView from './views/patient/PaymentResultView.vue'
import RefundsView from './views/admin/RefundsView.vue'
import PrescriptionsView from './views/patient/PrescriptionsView.vue'
import PrescriptionView from './views/PrescriptionView.vue'
import VerifyView from './views/VerifyView.vue'
import VisitView from './views/VisitView.vue'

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
'/admin/refunds': RefundsView,
'/patient/prescriptions': PrescriptionsView,
}

// Creates the routes of one panel from its menu.
// Pages that are not in the menu.
const extraPages = {
  patient: [
    { path: '/patient/book/:doctorId', component: BookingView, meta: { title: 'Book Appointment' } },
    { path: '/patient/payment/:transactionId', component: PaymentResultView, meta: { title: 'Payment Result' } },
    { path: '/patient/demo-payment/:transactionId', component: DemoPaymentView, meta: { title: 'Demo Payment' } },
    { path: '/patient/visit/:id', component: VisitView, meta: { title: 'Visit' } },
    { path: '/patient/prescription/:id', component: PrescriptionView, meta: { title: 'Prescription' } }
  ],
  doctor: [
    { path: '/doctor/visit/:id', component: VisitView, meta: { title: 'Visit' } },
    { path: '/doctor/prescription/:id', component: PrescriptionView, meta: { title: 'Prescription' } }
  ]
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
    { path: '/verify/:code', component: VerifyView },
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