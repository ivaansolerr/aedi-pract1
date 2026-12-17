import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { workService } from '@/services/workService';
import type { Pagination, Work, WorkFilters, CreateWorkData, UpdateWorkData } from '@/types/models';

const PAGE_SIZE = 6;
const EMPTY_FILTERS: WorkFilters = { title: '', type: '', genre: '', release_year: '' };
const EMPTY_PAGINATION: Pagination = { total: 0, page: 1, limit: PAGE_SIZE, totalPages: 0 };

type LoadMode = 'initial' | 'refresh' | 'more' | 'sync';
type DeleteWorkResult =
  { status: 'deleted' | 'missing' | 'unauthorized' | 'busy' } | { status: 'failed'; message: string };

export const WORK_NOT_FOUND = 'Obra no encontrada';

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
  let detailRequestId: string | null = null;

  // Save state
  const saving = ref<boolean>(false);
  const saveError = ref<string | null>(null);
  const deleting = ref(false);

  async function load(mode: LoadMode): Promise<void> {
    if (mode === 'more' && (loading.value || !hasMore.value)) {
      return;
    }

    const request = ++latestRequest;
    const page = mode === 'more' ? pagination.value.page + 1 : 1;
    const previousPage = pagination.value.page;
    const query = { ...filters.value, page, limit: PAGE_SIZE };
    loading.value = mode;
    errorMessage.value = null;
    failedMode = null;

    try {
      const data = await workService.getWorks(query);
      if (request !== latestRequest) return;

      const lastPage = mode === 'sync' ? Math.min(previousPage, data.pagination.totalPages) : page;
      const otherPages = await Promise.all(
        Array.from({ length: Math.max(0, lastPage - page) }, (_, index) =>
          workService.getWorks({ ...query, page: page + index + 1 }),
        ),
      );
      if (request === latestRequest) {
        const previous = mode === 'more' ? works.value : [];
        const uniqueWorks = new Map(previous.map((work) => [work.id, work]));
        for (const result of [data, ...otherPages]) {
          for (const work of result.works) {
            uniqueWorks.set(work.id, work);
          }
        }
        works.value = [...uniqueWorks.values()];
        pagination.value = { ...data.pagination, page: Math.max(1, lastPage) };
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

  function initializeCatalogue(): void {
    if (latestRequest === 0) void load('initial');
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
    detailRequestId = id;
    loadingDetail.value = true;
    errorDetail.value = null;
    if (currentWork.value?.id !== id) currentWork.value = null;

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
          errorDetail.value = WORK_NOT_FOUND;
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

  const currentWorkId = computed(() => currentWork.value?.id ?? null);

  async function saveWork(save: () => Promise<Work>, errorMessage: string): Promise<Work | null> {
    if (saving.value || deleting.value) return null;
    saving.value = true;
    saveError.value = null;

    try {
      const work = await save();
      latestDetailRequest++;
      currentWork.value = work;
      errorDetail.value = null;
      loadingDetail.value = false;
      await load('sync');
      return work;
    } catch (err: unknown) {
      saveError.value = (err as { response?: { data?: { message?: string } } }).response?.data?.message || errorMessage;
      return null;
    } finally {
      saving.value = false;
    }
  }

  function createWork(data: CreateWorkData): Promise<Work | null> {
    return saveWork(() => workService.createWork(data), 'Error al crear la obra.');
  }

  function updateWork(id: string, data: UpdateWorkData): Promise<Work | null> {
    return saveWork(() => workService.updateWork(id, data), 'Error al actualizar la obra.');
  }

  function clearSaveError(): void {
    saveError.value = null;
  }

  async function deleteWork(id: string): Promise<DeleteWorkResult> {
    if (deleting.value || saving.value) return { status: 'busy' };
    deleting.value = true;

    try {
      let status: 'deleted' | 'missing' = 'deleted';
      try {
        await workService.deleteWork(id);
      } catch (error: unknown) {
        const code = (error as { response?: { status?: number } })?.response?.status;
        if (code === 401) return { status: 'unauthorized' };
        if (code !== 404) {
          return {
            status: 'failed',
            message: 'No se pudo eliminar la obra. Comprueba tu conexión e inténtalo de nuevo.',
          };
        }
        status = 'missing';
      }

      works.value = works.value.filter((work) => work.id !== id);
      if (currentWork.value?.id === id || (loadingDetail.value && detailRequestId === id)) {
        latestDetailRequest++;
        currentWork.value = null;
        loadingDetail.value = false;
        errorDetail.value = WORK_NOT_FOUND;
      }
      await load('sync');
      return { status };
    } finally {
      deleting.value = false;
    }
  }

  return {
    works,
    filters,
    pagination,
    loading,
    errorMessage,
    hasFilters,
    hasMore,
    initializeCatalogue,
    setFilters,
    resetFilters,
    refresh,
    loadMore,
    retry,
    currentWork,
    loadingDetail,
    errorDetail,
    fetchWorkById,
    currentWorkId,
    saving,
    saveError,
    createWork,
    updateWork,
    clearSaveError,
    deleting,
    deleteWork,
  };
});
