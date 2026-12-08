import { createRouter, createWebHistory } from 'vue-router'
import LandingView from '@/views/LandingView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // 다른 페이지로 이동하면 맨 위에서 시작 (같은 페이지 안에서 query 만 바뀔 때는 유지)
  scrollBehavior: (to, from, saved) => saved ?? (to.path !== from.path ? { top: 0 } : false),
  routes: [
    { path: '/', name: 'Landing', component: LandingView },
    { path: '/items', name: 'ItemsList', component: () => import('@/views/items/ItemsListView.vue') },
    { path: '/items/:itemId', name: 'ItemDetail', component: () => import('@/views/items/ItemDetailView.vue') },
    { path: '/posts', name: 'PostsList', component: () => import('@/views/posts/PostsListView.vue') },
    { path: '/posts/:postId', name: 'PostDetail', component: () => import('@/views/posts/PostDetailView.vue') },
    { path: '/posts/:itemId/write', name: 'PostWrite', component: () => import('@/views/posts/PostWriteView.vue') },
    { path: '/insights', name: 'Insights', component: () => import('@/views/InsightsView.vue') },
  ],
})

export default router
