export function debounce(fn: any, ms: number) {
  let timeoutId: number;
  return function debouncedMethod() {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(fn, ms);
  };
}
