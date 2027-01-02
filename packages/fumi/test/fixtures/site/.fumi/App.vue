<script setup>
import { Content, useData } from "@tenjot/fumi/client";
import { data as pages } from "./toc.data";
const { page } = useData();
</script>

<template>
  <nav>
    <a v-for="item in page.data?.toc" :href="`#${item.id}`">{{ item.text }}</a>
  </nav>
  <main><Content /></main>
  <footer v-for="{ data } in pages">{{ data?.toc.map((item) => item.text).join(", ") }}</footer>
</template>
