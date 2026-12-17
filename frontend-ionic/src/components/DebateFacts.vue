<template>
  <p>Por {{ debate.author_name ?? 'Autor desconocido' }} · {{ debate.work_title ?? 'Obra no disponible' }}</p>
  <time v-if="date" :datetime="debate.created_at">{{ date }}</time>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { Debate } from '@/types/models';

const props = defineProps<{ debate: Debate }>();
const formatter = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' });
const date = computed(() => {
  const value = new Date(props.debate.created_at);
  return Number.isNaN(value.getTime()) ? '' : formatter.format(value);
});
</script>

<style scoped>
p {
  margin-block: 0.4rem;
  overflow-wrap: anywhere;
}

time {
  font-size: 0.875rem;
}
</style>
