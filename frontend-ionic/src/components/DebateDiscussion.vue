<template>
  <section class="discussion">
    <h2>Comentarios</h2>
    <p v-if="comments.length === 0">Todavía no hay comentarios.</p>
    <ul v-else class="comments">
      <li v-for="comment in comments" :key="comment.id">
        <strong>{{ comment.author_name ?? 'Usuario' }}</strong>
        <p>{{ comment.content }}</p>
      </li>
    </ul>

    <template v-if="auth.isAuthenticated">
      <form @submit.prevent="publish">
        <ion-textarea v-model="draft" label="Nuevo comentario" label-placement="stacked" :disabled="sending" />
        <ion-button type="submit" :disabled="sending">{{ sending ? 'Publicando…' : 'Publicar comentario' }}</ion-button>
        <p v-if="commentError" role="alert">{{ commentError }}</p>
      </form>

      <p v-if="subscriptionError" role="status">{{ subscriptionError }}</p>
      <ion-button v-if="subscribed !== undefined" fill="outline" :disabled="changing" @click="toggle">
        {{ subscribed ? 'Dejar de seguir el debate' : 'Seguir el debate' }}
      </ion-button>
      <ion-button v-else-if="subscriptionError" fill="outline" @click="loadSubscription">
        Reintentar seguimiento
      </ion-button>
      <p v-else role="status">Consultando seguimiento…</p>
    </template>
    <p v-else>Inicia sesión para comentar o seguir este debate.</p>
  </section>
</template>

<script setup lang="ts">
import { IonButton, IonTextarea } from '@ionic/vue';
import { isAxiosError } from 'axios';
import { onMounted, ref, watch } from 'vue';

import { debateService } from '@/services/debateService';
import { useAuthStore } from '@/stores/auth';
import type { Debate } from '@/types/models';

const props = defineProps<{ debate: Debate }>();
const auth = useAuthStore();
const comments = ref(props.debate.comments ?? []);
const draft = ref('');
const sending = ref(false);
const commentError = ref('');
const subscribed = ref<boolean>();
const changing = ref(false);
const subscriptionError = ref('');
let uncertain = false;

watch(
  () => props.debate.comments,
  (value) => {
    comments.value = value ?? [];
  },
);
onMounted(() => {
  if (auth.isAuthenticated) void loadSubscription();
});

async function loadSubscription(): Promise<void> {
  if (changing.value) return;
  changing.value = true;
  subscriptionError.value = '';
  try {
    subscribed.value = await debateService.getSubscription(props.debate.id);
  } catch {
    subscriptionError.value = 'No se pudo consultar si sigues este debate.';
  } finally {
    changing.value = false;
  }
}

async function toggle(): Promise<void> {
  if (changing.value || subscribed.value === undefined) return;
  changing.value = true;
  subscriptionError.value = '';
  try {
    subscribed.value = await debateService.setSubscription(props.debate.id, !subscribed.value);
  } catch {
    subscribed.value = undefined;
    subscriptionError.value = 'No se pudo confirmar el cambio. Consulta de nuevo el seguimiento.';
  } finally {
    changing.value = false;
  }
}

async function publish(): Promise<void> {
  if (sending.value || !auth.isAuthenticated) return;
  const content = draft.value.trim();
  if (!content) {
    commentError.value = 'Escribe un comentario antes de publicarlo.';
    return;
  }
  sending.value = true;
  commentError.value = '';
  try {
    if (uncertain) {
      const knownIds = new Set(comments.value.map((comment) => comment.id));
      const refreshed = await debateService.getDebateById(props.debate.id);
      comments.value = refreshed.comments ?? [];
      uncertain = false;
      if (
        comments.value.some(
          (comment) => !knownIds.has(comment.id) && comment.user_id === auth.user?.id && comment.content === content,
        )
      ) {
        draft.value = '';
        return;
      }
    }
    const comment = await debateService.addComment(props.debate.id, content);
    if (!comments.value.some((item) => item.id === comment.id)) {
      comments.value = [
        ...comments.value,
        { ...comment, author_name: comment.author_name ?? auth.user?.username ?? null },
      ];
    }
    draft.value = '';
  } catch (error: unknown) {
    uncertain = !isAxiosError(error) || !error.response || error.response.status >= 500;
    commentError.value = 'No se pudo confirmar el comentario. Puedes volver a intentarlo.';
  } finally {
    sending.value = false;
  }
}
</script>

<style scoped>
.discussion {
  margin-block-start: 1.25rem;
}

.comments {
  list-style: none;
  padding-inline-start: 0;
}

.comments li {
  border-block-end: 1px solid var(--ion-color-step-200, #ccc);
  padding-block: 0.6rem;
  overflow-wrap: anywhere;
}

.comments p {
  margin-block: 0.25rem;
  white-space: pre-wrap;
}
</style>
