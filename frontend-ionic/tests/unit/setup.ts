import { vi } from 'vitest';

// Mock Ionic custom elements for jsdom environment
const customElementsRegistry = new Map<string, CustomElementConstructor>();
const customElements = [
  'ion-app',
  'ion-page',
  'ion-header',
  'ion-toolbar',
  'ion-title',
  'ion-buttons',
  'ion-back-button',
  'ion-content',
  'ion-refresher',
  'ion-refresher-content',
  'ion-spinner',
  'ion-icon',
  'ion-card',
  'ion-card-header',
  'ion-card-title',
  'ion-card-subtitle',
  'ion-card-content',
  'ion-list',
  'ion-item',
  'ion-label',
  'ion-button',
  'ion-infinite-scroll',
  'ion-infinite-scroll-content',
  'ion-searchbar',
  'ion-select',
  'ion-select-option',
  'ion-input',
  'ion-tab-bar',
  'ion-tab-button',
  'ion-tabs',
  'ion-router-outlet',
];

customElements.forEach((tag) => {
  if (!customElementsRegistry.get(tag)) {
    class MockElement extends HTMLElement {
      connectedCallback() {}
      disconnectedCallback() {}
    }
    customElementsRegistry.set(tag, MockElement);
    vi.stubGlobal(tag, MockElement);
  }
});

// Mock customElements.define
const originalDefine = window.customElements.define.bind(window.customElements);
window.customElements.define = (name: string, constructor: CustomElementConstructor) => {
  customElementsRegistry.set(name, constructor);
  originalDefine(name, constructor);
};
window.customElements.get = (name: string) => customElementsRegistry.get(name) || null;

// Mock matchMedia
window.matchMedia = vi.fn().mockImplementation((query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
}));

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));
