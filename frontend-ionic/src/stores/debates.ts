import { isAxiosError } from 'axios';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { debateService } from '@/services/debateService';
import type { Debate, Pagination } from '@/types/models';

const PAGE_SIZE = 6;
const EMPTY_PAGINATION: Pagination = { total: 0, page: 1, limit: PAGE_SIZE, totalPages: 0 };

type LoadMode = 'initial' | 'refresh' | 'more' | 'sync';
export const DEBATE_NOT_FOUND = 'El debate no existe.';

export const useDebatesStore = defineStore('debates', () => {
  const debates = ref<Debate[]>([]);
  const workId = ref<string | undefined>();
  const pagination = ref<Pagination>({ ...EMPTY_PAGINATION });
  const hasMore = computed(() => pagination.value.page < pagination.value.totalPages);
  const loading = ref<LoadMode | null>(null);
  const listError = ref('');
  let listRequest = 0;
  let failedMode: LoadMode | null = null;

  const detail = ref<Debate | null>(null);
  const detailId = ref('');
  const loadingDetail = ref(false);
  const detailError = ref('');
  let detailRequest = 0;

  const saving = ref(false);
  const deletingId = ref<string | null>(null);

  async function load(mode: LoadMode): Promise<void> {
    if (mode === 'more' && (loading.value || !hasMore.value)) return;

    const request = ++listRequest;
    const lastLoadedPage = pagination.value.page;
    const page = mode === 'more' ? lastLoadedPage + 1 : 1;
    const query = { work_id: workId.value, page, limit: PAGE_SIZE };
    loading.value = mode;
    failedMode = null;
    listError.value = '';

    try {
      const first = await debateService.getDebates(query);
      if (request !== listRequest) return;

      const target = mode === 'sync' ? Math.min(lastLoadedPage, first.pagination.totalPages) : page;
      const pages = await Promise.all(
        Array.from({ length: Math.max(0, target - page) }, (_, index) =>
          debateService.getDebates({ ...query, page: page + index + 1 }),
        ),
      );
      if (request !== listRequest) return;

      const previous = mode === 'more' ? debates.value : [];
      const entries = [...previous, ...first.debates, ...pages.flatMap((result) => result.debates)];
      debates.value = [...new Map(entries.map((debate) => [debate.id, debate])).values()];
      pagination.value = { ...first.pagination, page: Math.max(1, target) };
    } catch {
      if (request === listRequest) {
        failedMode = mode;
        listError.value = 'No se pudieron cargar los debates. Comprueba tu conexión e inténtalo de nuevo.';
      }
    } finally {
      if (request === listRequest) loading.value = null;
    }
  }

  async function showList(filter?: string): Promise<void> {
    if (listRequest && workId.value === filter) return;
    workId.value = filter;
    debates.value = [];
    pagination.value = { ...EMPTY_PAGINATION };
    await load('initial');
  }

  function refresh(): Promise<void> {
    return load('refresh');
  }

  function loadMore(): Promise<void> {
    return listError.value ? Promise.resolve() : load('more');
  }

  function retry(): Promise<void> {
    return failedMode ? load(failedMode) : Promise.resolve();
  }

  async function fetchDetail(id: string): Promise<void> {
    const request = ++detailRequest;
    detailId.value = id;
    detail.value = null;
    detailError.value = '';
    loadingDetail.value = true;

    try {
      const debate = await debateService.getDebateById(id);
      if (request === detailRequest) detail.value = debate;
    } catch (error) {
      if (request === detailRequest) {
        detailError.value =
          isAxiosError(error) && error.response?.status === 404
            ? DEBATE_NOT_FOUND
            : 'No se pudo cargar el debate. Comprueba tu conexión e inténtalo de nuevo.';
      }
    } finally {
      if (request === detailRequest) loadingDetail.value = false;
    }
  }

  async function createDebate(id: string, input: Pick<Debate, 'title' | 'description'>): Promise<Debate | null> {
    if (saving.value) return null;
    saving.value = true;
    try {
      const debate = await debateService.createDebateForWork(id, input);
      if (listRequest) await load('sync');
      return debate;
    } finally {
      saving.value = false;
    }
  }

  async function deleteDebate(id: string): Promise<'deleted' | 'missing' | null> {
    if (deletingId.value) return null;
    deletingId.value = id;
    try {
      let result: 'deleted' | 'missing' = 'deleted';
      try {
        await debateService.deleteDebate(id);
      } catch (error) {
        if (!isAxiosError(error) || error.response?.status !== 404) throw error;
        result = 'missing';
      }

      debates.value = debates.value.filter((debate) => debate.id !== id);
      if (detailId.value === id) {
        detailRequest++;
        detail.value = null;
        loadingDetail.value = false;
        detailError.value = DEBATE_NOT_FOUND;
      }
      if (listRequest) await load('sync');
      return result;
    } finally {
      deletingId.value = null;
    }
  }

  return {
    debates,
    workId,
    pagination,
    hasMore,
    loading,
    listError,
    showList,
    refresh,
    loadMore,
    retry,
    detail,
    detailId,
    loadingDetail,
    detailError,
    fetchDetail,
    saving,
    deletingId,
    createDebate,
    deleteDebate,
  };
});
