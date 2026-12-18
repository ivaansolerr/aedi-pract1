import { onIonViewWillEnter, onIonViewWillLeave } from '@ionic/vue';
import { onUnmounted } from 'vue';

const guards = new Set<() => boolean>();

export function usePwaUpdateGuard(isBusy: () => boolean): void {
  onIonViewWillEnter(() => {
    guards.add(isBusy);
  });
  const remove = () => {
    guards.delete(isBusy);
  };
  onIonViewWillLeave(remove);
  onUnmounted(remove);
}

export function canApplyPwaUpdate(): boolean {
  return [...guards].every((isBusy) => !isBusy());
}
