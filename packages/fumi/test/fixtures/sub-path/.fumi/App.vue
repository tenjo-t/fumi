<script setup>
import { Content, useRoute } from "@tenjot/fumi/client";
const route = useRoute();
</script>

<template>
  <img class="logo" src="./logo.svg" />
  <p class="path">{{ route.path }}</p>
  <Content />
</template>
