import React, { useContext, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';

import { useDiscussionsProviders, useSaveDiscussionsSettings } from './data/apiHooks';

export interface DiscussionsContextData {
  courseId: string;
  /** The URL of the discussions settings modal. */
  path: string;
  /**
   * The provider being configured in the UI. On the settings step it is the
   * one in the URL. Otherwise it is the one the user picked, falling back to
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
  path: string;
  children: React.ReactNode;
}

const DiscussionsProvider = ({ courseId, path, children }: DiscussionsProviderProps) => {
  const { appId: routeAppId } = useParams();
  const { data: providers } = useDiscussionsProviders(courseId);
  const [pickedAppId, setPickedAppId] = useState<string | null>(null);
  const [hasValidationError, setHasValidationError] = useState(false);
  const saveSettings = useSaveDiscussionsSettings(courseId);

  const selectedAppId = routeAppId || pickedAppId || providers?.activeAppId || null;

  const contextValue = useMemo(() => ({
    courseId,
    path,
    selectedAppId,
    selectApp: setPickedAppId,
    hasValidationError,
    setHasValidationError,
    saveSettings,
  }), [courseId, path, selectedAppId, hasValidationError, saveSettings]);

  return (
    <DiscussionsContext.Provider value={contextValue}>
      {children}
    </DiscussionsContext.Provider>
  );
};

export default DiscussionsProvider;
