import type { Content } from '@shared/content/schema';

export interface VersionMetadata {
  versionId: string;
  updatedAt: string;
  updatedBy: string;
}

export interface StoredContent extends VersionMetadata {
  content: Content;
}

export interface PublishedContent {
  versionId: string | null;
  content: Content;
}
