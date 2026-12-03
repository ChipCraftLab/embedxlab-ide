import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { FeatureFlag, MaintenanceConfig } from '../types';

interface FeatureFlagContextValue {
  featureFlags: FeatureFlag[];
  isFeatureEnabled: (flagId: string) => boolean;
  refreshFeatureFlags: () => Promise<void>;
  toggleFeature: (flagId: string, enabled: boolean, token?: string) => Promise<boolean>;
  maintenance: MaintenanceConfig;
  loading: boolean;
}

const DEFAULT_MAINTENANCE: MaintenanceConfig = {
  isMaintenanceMode: false,
  announcementBanner: '',
  announcementType: 'info',
  allowedRolesDuringMaintenance: ['SuperAdmin', 'Admin']
};

const FeatureFlagContext = createContext<FeatureFlagContextValue>({
  featureFlags: [],
  isFeatureEnabled: () => true,
  refreshFeatureFlags: async () => {},
  toggleFeature: async () => false,
  maintenance: DEFAULT_MAINTENANCE,
  loading: false
});

export const FeatureFlagProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>(DEFAULT_MAINTENANCE);
  const [loading, setLoading] = useState(false);

  const refreshFeatureFlags = useCallback(async () => {
    try {
      const res = await fetch('/api/features');
      const data = await res.json();
      if (data.success && Array.isArray(data.features)) {
        setFeatureFlags(data.features);
        if (data.maintenance) {
          setMaintenance(data.maintenance);
        }
      }
    } catch (e) {
      console.warn('[FeatureFlagProvider] Failed to fetch feature flags, using defaults:', e);
    }
  }, []);

  useEffect(() => {
    refreshFeatureFlags();
    // Poll every 10 seconds for real-time super admin modular toggles
    const interval = setInterval(refreshFeatureFlags, 10000);
    return () => clearInterval(interval);
  }, [refreshFeatureFlags]);

  const isFeatureEnabled = useCallback((flagId: string): boolean => {
    if (!featureFlags.length) return true; // Default open until flags loaded
    const flag = featureFlags.find(f => f.id === flagId);
    return flag ? flag.enabled : true;
  }, [featureFlags]);

  const toggleFeature = useCallback(async (flagId: string, enabled: boolean, token?: string): Promise<boolean> => {
    try {
      const authToken = token || localStorage.getItem('embedxlab_token') || '';
      const res = await fetch(`/api/admin/super/features/${flagId}/toggle`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ enabled })
      });
      const data = await res.json();
      if (data.success) {
        setFeatureFlags(prev => prev.map(f => f.id === flagId ? { ...f, enabled } : f));
        return true;
      }
    } catch (e) {
      console.error('[FeatureFlagProvider] Error toggling feature:', e);
    }
    return false;
  }, []);

  return (
    <FeatureFlagContext.Provider
      value={{
        featureFlags,
        isFeatureEnabled,
        refreshFeatureFlags,
        toggleFeature,
        maintenance,
        loading
      }}
    >
      {children}
    </FeatureFlagContext.Provider>
  );
};

export const useFeatureFlags = () => useContext(FeatureFlagContext);
