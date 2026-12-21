import ejemplo from '@shared/content/ejemplo.json';
import { contentSchema } from '@shared/content/schema';
import { toSections } from './content-sections';

export const exampleContent = contentSchema.parse(ejemplo);
export const exampleSections = toSections(exampleContent);
