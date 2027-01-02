<script setup>
import { ref } from "vue";
const props = defineProps({ initial: Number, label: String, items: Array, big: Boolean });
const count = ref(props.initial ?? 0);
</script>

<template>
  <button class="counter" @click="count++">
    {{ label }}:{{ count }}:{{ items?.length }}:{{ big }}
  </button>
</template>

<style>
.counter {
  color: rgb(1, 2, 3);
}
</style>
