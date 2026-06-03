<template>
  <div class="appWrap">
    <router-view v-slot="{ Component, route }">
      <transition name="page" mode="out-in">
        <component :is="Component" :key="route.fullPath" />
      </transition>
    </router-view>
  </div>
</template>

<style>
/* Keeps the app from creating its own background; backgrounds come from pages/backdrops */
.appWrap {
  min-height: 100vh;
  overflow-x: hidden; /* avoids tiny sideways scroll during transitions */
}

/* page transition */
.page-enter-active,
.page-leave-active {
  transition: opacity 180ms ease, transform 180ms ease;
  will-change: opacity, transform;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none;
  }
  .page-enter-from,
  .page-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
