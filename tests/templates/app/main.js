import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import './style.css'
import App from './App.vue'

const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    { path: '/', component: () => import('./pages/DashboardPage.vue') },
    { path: '/components', component: () => import('./pages/ComponentsPage.vue') },
    { path: '/form', component: () => import('./pages/ApplicationFormPage.vue') },
  ],
})
createApp(App).use(router).mount('#app')
