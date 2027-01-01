export type LtiVersion = 'lti_1p1' | 'lti_1p3';

export type ConfigurationContext = { type: 'course' | 'organization' | 'site'; key?: string; name?: string; };

export type AgsMode = 'disabled' | 'declarative' | 'programmatic';

export interface CatalogRow {
  configId: string;
  name: string | null;
  isActive: boolean;
  description: string;
  version: LtiVersion | null;
  createdAt: string;
  updatedAt: string;
  canManage: boolean;
  deepLinkingEnabled: boolean;
  agsMode: AgsMode;
  nrpsEnabled: boolean;
  context: ConfigurationContext | null;
}

export interface CatalogQuery {
  search?: string;
  contextType?: ConfigurationContext['type'];
  status?: 'active' | 'inactive';
  /** Unknown versions are valid filters and return an empty page. */
  version?: string;
  org?: string;
  /** Exact course-run filter; forces course-level context_type. */
  courseKey?: string;
  ordering?: 'recent' | 'name' | 'updated';
  page?: number;
}

export interface CatalogPage {
  count: number;
  next: string | null;
  previous: string | null;
  numPages: number;
  currentPage: number;
  start: number;
  results: CatalogRow[];
}

export type CatalogFailure = 'unsupported' | 'unauthorized' | 'invalidPage' | 'unavailable';
