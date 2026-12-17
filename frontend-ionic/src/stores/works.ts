import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { workService } from '@/services/workService';
import type { Pagination, Work, WorkFilters } from '@/types/models';

const PAGE_SIZE = 6;
const EMPTY_FILTERS: WorkFilters = { title: '', type: '', genre: '', release_year: '' };
const EMPTY_PAGINATION: Pagination = { total: 0, page: 1, limit: PAGE_SIZE, totalPages: 0 };

type LoadMode = 'initial' | 'refresh' | 'more';

export const useWorksStore = defineStore('works', () => {
  const works = ref<Work[]>([]);
  const filters = ref<WorkFilters>({ ...EMPTY_FILTERS });
  const pagination = ref<Pagination>({ ...EMPTY_PAGINATION });
  const loading = ref<LoadMode | null>(null);
  const errorMessage = ref<string | null>(null);
  const hasFilters = computed(() => Object.values(filters.value).some(Boolean));
  const hasMore = computed(() => pagination.value.page < pagination.value.totalPages);
  let latestRequest = 0;
  let failedMode: LoadMode | null = null;

  // Detail state
  const currentWork = ref<Work | null>(null);
  const loadingDetail = ref<boolean>(false);
  const errorDetail = ref<string | null>(null);
  let latestDetailRequest = 0;

  async function load(mode: LoadMode): Promise<void> {
    if (mode === 'more' && (loading.value || !hasMore.value)) {
      return;
    }

    const request = ++latestRequest;
    const page = mode === 'more' ? pagination.value.page + 1 : 1;
    loading.value = mode;
    errorMessage.value = null;
    failedMode = null;

    try {
      const data = await workService.getWorks({ ...filters.value, page, limit: PAGE_SIZE });
      if (request === latestRequest) {
        const previous = mode === 'more' ? works.value : [];
        const uniqueWorks = new Map(previous.map((work) => [work.id, work]));
        for (const work of data.works) {
          uniqueWorks.set(work.id, work);
        }
        works.value = [...uniqueWorks.values()];
        pagination.value = data.pagination;
      }
    } catch {
      if (request === latestRequest) {
        failedMode = mode;
        errorMessage.value = 'No se pudo cargar el catálogo de obras. Comprueba tu conexión e inténtalo de nuevo.';
      }
    } finally {
      if (request === latestRequest) {
        loading.value = null;
      }
    }
  }

  function setFilters(criteria: Partial<WorkFilters>): Promise<void> {
    filters.value = { ...filters.value, ...criteria };
    works.value = [];
    pagination.value = { ...EMPTY_PAGINATION };
    return load('initial');
  }

  function resetFilters(): Promise<void> {
    return setFilters(EMPTY_FILTERS);
  }

  function refresh(): Promise<void> {
    return load('refresh');
  }

  async function loadMore(): Promise<void> {
    if (!errorMessage.value) {
      await load('more');
    }
  }

  async function retry(): Promise<void> {
    if (failedMode) {
      await load(failedMode);
    }
  }

  async function fetchWorkById(id: string): Promise<void> {
    const request = ++latestDetailRequest;
    loadingDetail.value = true;
    errorDetail.value = null;

    try {
      const work = await workService.getWorkById(id);
      if (request === latestDetailRequest) {
        currentWork.value = work;
      }
    } catch (err: unknown) {
      if (request === latestDetailRequest) {
        currentWork.value = null;
        const status = (err as { response?: { status?: number } }).response?.status;
        if (status === 404) {
          errorDetail.value = 'Obra no encontrada';
        } else {
          errorDetail.value = 'No se pudo cargar la obra. Comprueba tu conexión e inténtalo de nuevo.';
        }
      }
    } finally {
      if (request === latestDetailRequest) {
        loadingDetail.value = false;
      }
    }
  }

  function clearCurrentWork(): void {
    currentWork.value = null;
    errorDetail.value = null;
  }

  const currentWorkId = computed(() => currentWork.value?.id ?? null);

  return {
    works,
    filters,
    pagination,
    loading,
    errorMessage,
    hasFilters,
    hasMore,
    setFilters,
    resetFilters,
    refresh,
    loadMore,
    retry,
    currentWork,
    loadingDetail,
    errorDetail,
    fetchWorkById,
    clearCurrentWork,
    currentWorkId,
  };
});
