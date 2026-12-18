import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { debateShareContent, shareResource, workShareContent } from '@/services/shareService';

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: vi.fn(), isPluginAvailable: vi.fn() },
}));
vi.mock('@capacitor/share', () => ({ Share: { canShare: vi.fn(), share: vi.fn() } }));

const publicOrigin = 'https://debates.example.org';
const work = { id: 'obra-1', title: 'Dune', genre: 'Ciencia ficción', release_year: 1965 };
const debate = {
  id: 'debate-1',
  title: 'Adaptaciones',
  description: '¿Qué cambia en la película?',
  work_title: work.title,
};
const content = workShareContent(work, publicOrigin);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
  vi.mocked(Capacitor.isPluginAvailable).mockReturnValue(true);
});

afterEach(() => vi.unstubAllGlobals());

describe('contenidos para compartir', () => {
  it('incluye la información pública y una ruta de Ionic para cada tipo de ficha', () => {
    expect(content).toEqual({
      title: 'Dune',
      text: 'Dune\nCiencia ficción\n1965',
      url: `${publicOrigin}/tabs/works/obra-1`,
    });
    expect(debateShareContent(debate, publicOrigin + '/')).toEqual({
      title: 'Adaptaciones',
      text: 'Adaptaciones\n¿Qué cambia en la película?\nObra: Dune',
      url: `${publicOrigin}/tabs/debates/debate-1`,
    });
    expect(debateShareContent({ ...debate, work_title: null }, '').text).toBe(
      'Adaptaciones\n¿Qué cambia en la película?',
    );
  });

  it.each([
    '',
    'malformado',
    'http://debates.example.org',
    'https://10.0.2.2:4000',
    'https://localhost',
    'https://app.local',
    'https://app.test',
    'https://usuario:secreto@debates.example.org',
    'https://debates.example.org/api',
    'https://debates.example.org?token=secreto',
  ])('omite el enlace con origen %s', (origin) => {
    expect(workShareContent(work, origin)).not.toHaveProperty('url');
  });

  it('excluye las direcciones locales y los datos de autenticación presentes en el texto', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const payload = debateShareContent(
      { ...debate, description: 'Nota http://10.0.2.2:4000/api 192.168.1.1:8100 Bearer secreto auth_token=privado' },
      publicOrigin,
    );
    expect(await shareResource(payload)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(`Adaptaciones\nNota\nObra: Dune\n${publicOrigin}/tabs/debates/debate-1`);
  });
});

describe('compartición nativa', () => {
  beforeEach(() => vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true));

  it('comprueba la capacidad y envía el contenido al plugin oficial', async () => {
    vi.mocked(Share.canShare).mockResolvedValue({ value: true });
    expect(await shareResource(content)).toBe('shared');
    expect(Share.canShare).toHaveBeenCalledOnce();
    expect(Share.share).toHaveBeenCalledExactlyOnceWith({ ...content, dialogTitle: 'Compartir' });
  });

  it('no abre el selector si falta el plugin o la capacidad', async () => {
    vi.mocked(Capacitor.isPluginAvailable).mockReturnValueOnce(false);
    expect(await shareResource(content)).toBe('unavailable');
    expect(Share.canShare).not.toHaveBeenCalled();
    vi.mocked(Share.canShare).mockResolvedValue({ value: false });
    expect(await shareResource(content)).toBe('unavailable');
    expect(Share.share).not.toHaveBeenCalled();
  });

  it('distingue la cancelación de un error al abrir el selector', async () => {
    vi.mocked(Share.canShare).mockResolvedValue({ value: true });
    vi.mocked(Share.share)
      .mockRejectedValueOnce(new Error('Share canceled'))
      .mockRejectedValueOnce(new Error('Plugin error'));
    expect(await shareResource(content)).toBe('cancelled');
    expect(await shareResource(content)).toBe('failed');
  });
});

describe('compartición web', () => {
  it('usa Web Share desde el gesto y no copia si se cancela', async () => {
    const share = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new DOMException('Cancelada', 'AbortError'));
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { share, canShare: () => true, clipboard: { writeText } });
    expect(await shareResource(content)).toBe('shared');
    expect(await shareResource(content)).toBe('cancelled');
    expect(share).toHaveBeenCalledWith(content);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copia cuando Web Share no acepta el contenido y comunica el rechazo del portapapeles', async () => {
    const share = vi.fn();
    const writeText = vi.fn().mockRejectedValue(new Error('Permiso denegado'));
    vi.stubGlobal('navigator', { share, canShare: () => false, clipboard: { writeText } });
    expect(await shareResource(content)).toBe('failed');
    expect(share).not.toHaveBeenCalled();
    expect(writeText).toHaveBeenCalledOnce();
    vi.stubGlobal('navigator', {});
    expect(await shareResource(content)).toBe('unavailable');
  });
});
