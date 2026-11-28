import { useCallback, useMemo, useState } from 'react';
import { AirWiseContext } from './airWiseContext';
import { usePersistedState } from './usePersistedState';
import { useEnvironmentFeed } from './useEnvironmentFeed';
import { useFamilyProfiles } from './useFamilyProfiles';
import { useAssistantChat } from './useAssistantChat';
import { buildAirWiseContext } from '../utils/aiContextBuilder';
import { initialIndoorHacks } from '../data/recommendations';
import { initialImpactActions } from '../data/impact';
import { reportTypes } from '../data/community';

const DEFAULT_COORDS = {
  city: 'Hyderabad',
  region: 'Telangana, India',
  latitude: 17.385,
  longitude: 78.4867,
};

/**
 * Root state provider orchestrating live telemetry, household profiles, field reports, and AI context.
 */
export function AirWiseProvider({ children }) {
  const [currentLocation, setCurrentLocation] = usePersistedState('airwise_current_location', DEFAULT_COORDS);
  const [communityReports, setCommunityReports] = usePersistedState('airwise_community_reports', []);
  const [appliedHackIds, setAppliedHackIds] = usePersistedState('airwise_applied_hacks', []);
  const [adoptedImpactIds, setAdoptedImpactIds] = usePersistedState('airwise_adopted_impact', []);
  const [notifications, setNotifications] = useState([]);

  const env = useEnvironmentFeed(currentLocation);
  const family = useFamilyProfiles(currentLocation, env.airQuality, env.weather);

  const buildAiContext = useCallback(
    () =>
      buildAirWiseContext({
        currentLocation,
        airQuality: env.airQuality,
        weather: env.weather,
        familyMembers: family.familyMembers,
      }),
    [currentLocation, env.airQuality, env.weather, family.familyMembers]
  );

  const chat = useAssistantChat(buildAiContext);

  const selectLocation = useCallback(
    (loc) => {
      setCurrentLocation({
        city: loc.city,
        region: loc.region || loc.formatted || '',
        latitude: loc.latitude,
        longitude: loc.longitude,
      });
      setNotifications((prev) => [
        {
          id: `notif-loc-${Date.now()}`,
          title: `Switched location to ${loc.city}`,
          message: 'Updating live environmental conditions from local monitoring stations.',
          time: 'Just now',
          unread: true,
          type: 'window',
        },
        ...prev,
      ]);
    },
    [setCurrentLocation]
  );

  const toggleHackApplied = useCallback(
    (hackId) => {
      setAppliedHackIds((prev) =>
        prev.includes(hackId) ? prev.filter((id) => id !== hackId) : [...prev, hackId]
      );
    },
    [setAppliedHackIds]
  );

  const toggleImpactAdopted = useCallback(
    (impactId) => {
      setAdoptedImpactIds((prev) =>
        prev.includes(impactId) ? prev.filter((id) => id !== impactId) : [...prev, impactId]
      );
    },
    [setAdoptedImpactIds]
  );

  const addCommunityReport = useCallback(
    (reportInput) => {
      const chosenType = reportTypes.find((t) => t.id === reportInput.typeId) || reportTypes[0];
      const newReport = {
        id: `rep-${Date.now()}`,
        typeId: chosenType.id,
        typeLabel: chosenType.label,
        zoneName: reportInput.zoneName || currentLocation.city,
        locationDetail: reportInput.locationDetail.trim(),
        note: reportInput.note.trim(),
        latitude: reportInput.latitude || currentLocation.latitude,
        longitude: reportInput.longitude || currentLocation.longitude,
        timeAgo: 'Just now',
        confirmations: 1,
        confirmedByMe: true,
      };
      setCommunityReports((prev) => [newReport, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `Report submitted: ${newReport.typeLabel}`,
          message: `${newReport.zoneName} · ${newReport.locationDetail}`,
          time: 'Just now',
          unread: true,
          type: 'community',
        },
        ...prev,
      ]);
    },
    [currentLocation.city, currentLocation.latitude, currentLocation.longitude, setCommunityReports]
  );

  const toggleConfirmReport = useCallback(
    (reportId) => {
      setCommunityReports((prev) =>
        prev.map((r) => {
          if (r.id !== reportId) return r;
          const nextConfirmed = !r.confirmedByMe;
          return {
            ...r,
            confirmedByMe: nextConfirmed,
            confirmations: nextConfirmed ? r.confirmations + 1 : Math.max(0, r.confirmations - 1),
          };
        })
      );
    },
    [setCommunityReports]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const value = useMemo(
    () => ({
      currentLocation,
      ...env,
      dailyTimeline: env.airQuality?.dailyTimeline || [],
      ...family,
      indoorHacks: initialIndoorHacks,
      appliedHackIds,
      impactActions: initialImpactActions,
      adoptedImpactIds,
      communityReports,
      notifications,
      ...chat,
      selectLocation,
      toggleHackApplied,
      toggleImpactAdopted,
      addCommunityReport,
      toggleConfirmReport,
      markAllNotificationsRead,
    }),
    [
      currentLocation,
      env,
      family,
      appliedHackIds,
      adoptedImpactIds,
      communityReports,
      notifications,
      chat,
      selectLocation,
      toggleHackApplied,
      toggleImpactAdopted,
      addCommunityReport,
      toggleConfirmReport,
      markAllNotificationsRead,
    ]
  );

  return <AirWiseContext.Provider value={value}>{children}</AirWiseContext.Provider>;
}
