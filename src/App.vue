<template>
  <router-view />
</template>

<script setup>
import { useUserStore } from '@/stores/user'
import { onMounted } from 'vue'

const userStore = useUserStore()

onMounted(() => {
  userStore.loadFromStorage()
  if (userStore.isLoggedIn) {
    userStore.loadPermissions().catch(() => {})
  }
})
</script>
