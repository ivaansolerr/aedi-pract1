import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

import type { Debate, Work } from '@/types/models';

type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'unavailable' | 'failed';

export interface ResourceShareContent {
  title: string;
  text: string;
  url?: string;
}

function publicResourceUrl(origin: string, collection: 'works' | 'debates', id: string): string | undefined {
  if (!/^[\w-]+$/.test(id)) return;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return;
  }
  const hostname = url.hostname.replace(/\.$/, '');
  if (
    url.protocol !== 'https:' ||
    !/\.[a-z][a-z0-9-]*$/i.test(hostname) ||
    /\.(?:localhost|local|internal|test|invalid|example|lan|home\.arpa)$/i.test(hostname) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    return;
  }
  return `${url.origin}/tabs/${collection}/${id}`;
}

function cleanText(value: string): string {
  return (
    value
      // Links in user-authored text can contain development endpoints or private query parameters.
      .replace(/\b[a-z][a-z\d+.-]*:\/\/[^\s<>"']+/gi, '')
      .replace(/\bBearer\s+[^\s,;]+|\beyJ[\w-]+\.[\w-]+\.[\w-]+/gi, '')
      .replace(
        /\b(?:auth[_-]?token|access[_-]?token|token|password|contraseña|api[_-]?key)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
        '',
      )
      .replace(
        /\b(?:[\w.-]*\b(?:localhost|[\w-]+\.(?:local|internal|lan|test))|(?:\d{1,3}\.){3}\d{1,3})(?::\d+)?(?:[/?#][^\s<>"']*)?/gi,
        '',
      )
      .replace(/\[(?:[\da-f]*:)+[\da-f]*\](?::\d+)?(?:[/?#][^\s<>"']*)?/gi, '')
      .trim()
  );
}

function shareContent(title: string, details: string[], url: string | undefined): ResourceShareContent {
  const safeTitle = cleanText(title) || 'Debates de Ficción';
  return {
    title: safeTitle,
    text: [safeTitle, ...details.map(cleanText).filter(Boolean)].join('\n'),
    ...(url ? { url } : {}),
  };
}

export function workShareContent(
  work: Pick<Work, 'id' | 'title' | 'genre' | 'release_year'>,
  origin = import.meta.env.VITE_PUBLIC_APP_ORIGIN ?? '',
): ResourceShareContent {
  const year = Number.isFinite(work.release_year) ? String(work.release_year) : '';
  return shareContent(work.title, [work.genre, year], publicResourceUrl(origin, 'works', work.id));
}

export function debateShareContent(
  debate: Pick<Debate, 'id' | 'title' | 'description' | 'work_title'>,
  origin = import.meta.env.VITE_PUBLIC_APP_ORIGIN ?? '',
): ResourceShareContent {
  const workTitle = cleanText(debate.work_title ?? '');
  const details = [debate.description, workTitle ? `Obra: ${workTitle}` : ''];
  return shareContent(debate.title, details, publicResourceUrl(origin, 'debates', debate.id));
}

export async function shareResource(content: ResourceShareContent): Promise<ShareOutcome> {
  let sharing = false;
  try {
    if (Capacitor.isNativePlatform()) {
      if (!Capacitor.isPluginAvailable('Share') || !(await Share.canShare()).value) return 'unavailable';
      sharing = true;
      await Share.share({ ...content, dialogTitle: 'Compartir' });
      return 'shared';
    }

    if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(content))) {
      sharing = true;
      await navigator.share(content);
      return 'shared';
    }

    if (!navigator.clipboard?.writeText) return 'unavailable';
    await navigator.clipboard.writeText(content.url ? `${content.text}\n${content.url}` : content.text);
    return 'copied';
  } catch (error: unknown) {
    if (
      sharing &&
      error &&
      typeof error === 'object' &&
      (('name' in error && error.name === 'AbortError') || ('message' in error && error.message === 'Share canceled'))
    ) {
      return 'cancelled';
    }
    return 'failed';
  }
}
