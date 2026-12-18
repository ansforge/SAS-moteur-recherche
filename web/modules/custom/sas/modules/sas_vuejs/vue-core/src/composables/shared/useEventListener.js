import { onMounted, onUnmounted } from 'vue';

export function useEventListener({
 el = document, eventName, handler, options = {},
}) {
  onMounted(() => {
    el.addEventListener(eventName, handler, options);
  });

  onUnmounted(() => {
    el.removeEventListener(eventName, handler, options);
  });
}
