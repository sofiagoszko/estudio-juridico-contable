export type MediaRepository = ReturnType<typeof createMediaRepository>;

export function createMediaRepository(bucket: R2Bucket) {
  return {
    get: (key: string) => bucket.get(key),
  };
}
