export const undoDuration = 8500;
export async function withBusy<T>(job: () => Promise<T>, show: (visible: boolean) => void) {
  let since: number | undefined;
  const timer = setTimeout(() => {
    since = performance.now();
    show(true);
  }, 300);
  try {
    return await job();
  } finally {
    clearTimeout(timer);
    if (since !== undefined) {
      const left = 500 - (performance.now() - since);
      if (left > 0) await new Promise((resolve) => setTimeout(resolve, left));
      show(false);
    }
  }
}
