import type { ServicePageContent } from './types';

export { itPages } from './it';
export { marketingPages } from './marketing';
export { designPages } from './design';

import { itPages } from './it';
import { marketingPages } from './marketing';
import { designPages } from './design';

export const servicePages: Record<string, ServicePageContent> = {
  ...itPages,
  ...marketingPages,
  ...designPages,
};

export type {
  ServicePageContent,
  ServicePageCard,
  ServicePageFaqItem,
  ServicePageStep,
} from './types';
