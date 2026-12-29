export interface MotivationRequester<T> {
  request: (fetcher: () => Promise<T>) => Promise<void>;
}

/**
 * Coordinates motivation requests so only the latest in-flight request can
 * update message state, fallback state, or clear the loading indicator.
 */
export function createMotivationRequester<T>(handlers: {
  fallback: T;
  onError?: (error: unknown) => void;
  onLoadingChange: (loading: boolean) => void;
  onSuccess: (data: T) => void;
}): MotivationRequester<T> {
  let latestRequestId = 0;

  return {
    async request(fetcher) {
      const requestId = ++latestRequestId;
      handlers.onLoadingChange(true);
      try {
        const data = await fetcher();
        if (requestId !== latestRequestId) return;
        handlers.onSuccess(data);
      } catch (error) {
        if (requestId !== latestRequestId) return;
        handlers.onError?.(error);
        handlers.onSuccess(handlers.fallback);
      } finally {
        if (requestId === latestRequestId) {
          handlers.onLoadingChange(false);
        }
      }
    },
  };
}
