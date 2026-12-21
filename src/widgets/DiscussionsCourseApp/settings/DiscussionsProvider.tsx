import React, {
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useSearchParams } from 'react-router-dom';

import { useDiscussionsProviders, useSaveDiscussionsSettings } from './data/apiHooks';

/**
 * The search param that names the provider whose settings form shows: `discussion/settings?provider=piazza`. Without
 * it, the settings show the provider list.
 */
export const providerSearchParam = 'provider';

export interface DiscussionsContextData {
  courseId: string;
  /**
   * The provider whose settings form shows, as the address names it, or `null` while the provider list shows.
   */
  configuredAppId: string | null;
  /** Shows a provider's settings form, in a new history entry. */
  configureApp: (appId: string) => void;
  /** Goes back to the provider list, in a new history entry. */
  showAppList: () => void;
  /** Closes the settings. */
  onClose: () => void;
  /**
   * The provider being configured in the UI. On the settings step it is the
   * one in the address. Otherwise it is the one the user picked, falling back to
   * the provider the course uses (`activeAppId`) until they pick one.
   */
  selectedAppId: string | null;
  selectApp: (appId: string) => void;
  /** Whether the settings form currently has validation errors. */
  hasValidationError: boolean;
  setHasValidationError: (hasError: boolean) => void;
  /**
   * The one save mutation shared by the whole modal, so that the provider
   * list, the settings form and its save button all see the same save.
   */
  saveSettings: ReturnType<typeof useSaveDiscussionsSettings>;
}

export const DiscussionsContext = React.createContext<DiscussionsContextData | undefined>(undefined);

export const useDiscussionsContext = (): DiscussionsContextData => {
  const ctx = useContext(DiscussionsContext);
  if (ctx === undefined) {
    throw new Error('useDiscussionsContext() was used in a component without a <DiscussionsProvider> ancestor.');
  }
  return ctx;
};

interface DiscussionsProviderProps {
  courseId: string;
  onClose: () => void;
  children: React.ReactNode;
}

const DiscussionsProvider = ({ courseId, onClose, children }: DiscussionsProviderProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const configuredAppId = searchParams.get(providerSearchParam);
  const { data: providers } = useDiscussionsProviders(courseId);
  const [pickedAppId, setPickedAppId] = useState<string | null>(null);
  const [hasValidationError, setHasValidationError] = useState(false);
  const saveSettings = useSaveDiscussionsSettings(courseId);

  const selectedAppId = configuredAppId || pickedAppId || providers?.activeAppId || null;

  // The step is in the address, so that the browser's Back and Forward move between the steps, and a reload stays on
  // the step. Other search params are kept.
  const setConfiguredAppId = useCallback((appId: string | null) => {
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      if (appId) {
        next.set(providerSearchParam, appId);
      } else {
        next.delete(providerSearchParam);
      }
      return next;
    }, { preventScrollReset: true });
  }, [setSearchParams]);
  const configureApp = useCallback((appId: string) => setConfiguredAppId(appId), [setConfiguredAppId]);
  const showAppList = useCallback(() => setConfiguredAppId(null), [setConfiguredAppId]);

  const contextValue = useMemo(() => ({
    courseId,
    configuredAppId,
    configureApp,
    showAppList,
    onClose,
    selectedAppId,
    selectApp: setPickedAppId,
    hasValidationError,
    setHasValidationError,
    saveSettings,
  }), [
    courseId,
    configuredAppId,
    configureApp,
    showAppList,
    onClose,
    selectedAppId,
    hasValidationError,
    saveSettings,
  ]);

  return (
    <DiscussionsContext.Provider value={contextValue}>
      {children}
    </DiscussionsContext.Provider>
  );
};

export default DiscussionsProvider;
