/**
 * Team sizes enum
 * @enum
 */
export const TeamSizes = {
  DEFAULT: 5,
  MIN: 1,
  MAX: 500,
} as const;

/**
 * Group types enum
 * @enum
 */
export const GroupTypes = {
  OPEN: 'open',
  PUBLIC_MANAGED: 'public_managed',
  PRIVATE_MANAGED: 'private_managed',
  OPEN_MANAGED: 'open_managed',
} as const;
