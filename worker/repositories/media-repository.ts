export type MediaRepository = ReturnType<typeof createMediaRepository>;

export function createMediaRepository(bucket: R2Bucket) {
  return {
    get: (key: string) => bucket.get(key),
    put: async (key: string, bytes: Uint8Array, contentType: string) => {
      await bucket.put(key, bytes, { httpMetadata: { contentType } });
    },
  };
}
