import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layout/MainLayout.vue'
import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import DevicesView from '../views/DevicesView.vue'
import AlarmsView from '../views/AlarmsView.vue'
import UsersView from '../views/UsersView.vue'

const routes = [
    { path: '/login', component: LoginView },
    {
        path: '/',
        component: MainLayout,
        redirect: '/dashboard',
        children:[
            { path: 'dashboard', component: DashboardView },
            { path: 'devices', component: DevicesView },
            { path: 'alarms', component: AlarmsView },
            { path: 'users', component: UsersView },
        ],
    },    
]
const router = createRouter({
    history: createWebHistory(),
    routes,
})

router.beforeEach((to) => {
  const token = localStorage.getItem('token')
  if (to.path !== '/login' && !token) {
    return '/login'
  }
})

export default router