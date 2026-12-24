export const fetchThatNeverAnswers: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('Se agotó el tiempo', 'TimeoutError'));
    });
  });
