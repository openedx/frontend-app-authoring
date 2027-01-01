export const row = {
  config_id: '1e770d62-84b7-450a-b9fa-5f7426a190c1',
  name: 'Shared tool',
  is_active: true,
  description: '',
  version: 'lti_1p3',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  can_manage: false,
  deep_linking_enabled: false,
  ags_mode: 'declarative',
  nrps_enabled: false,
  context: { type: 'site' },
};

export const empty = {
  count: 0,
  next: null,
  previous: null,
  num_pages: 1,
  current_page: 1,
  start: 0,
  results: [],
};

export const page = {
  ...empty,
  count: 1,
  results: [row],
};
