import { useCallback, useMemo, useState } from 'react';
import { AirWiseContext } from './airWiseContext';
import { usePersistedState } from './usePersistedState';
import { useEnvironmentFeed } from './useEnvironmentFeed';
import { useFamilyProfiles } from './useFamilyProfiles';
import { useAssistantChat } from './useAssistantChat';
import { buildAirWiseContext } from '../utils/aiContextBuilder';
import { createUniqueId } from '../utils/idGenerator';
import { initialIndoorHacks } from '../data/recommendations';
import { initialImpactActions } from '../data/impact';
import { reportTypes } from '../data/community';

const DEFAULT_COORDS = {
  city: 'Hyderabad',
  region: 'Telangana, India',
  latitude: 17.385,
  longitude: 78.4867,
};

function toggleListItem(prev, id) {
  return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
}

function createNotification(title, message, type) {
  return {
    id: createUniqueId(`notif-${type}`),
    title,
    message,
    time: 'Just now',
    unread: true,
    type,
  };
}

function buildNewReport(reportInput, currentLocation) {
  const chosenType = reportTypes.find((t) => t.id === reportInput.typeId) || reportTypes[0];
  return {
    id: createUniqueId('rep'),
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
}

function updateConfirmationList(reports, reportId) {
  return reports.map((r) => {
    if (r.id !== reportId) return r;
    const nextConfirmed = !r.confirmedByMe;
    return {
      ...r,
      confirmedByMe: nextConfirmed,
      confirmations: nextConfirmed ? r.confirmations + 1 : Math.max(0, r.confirmations - 1),
    };
  });
}

function isValidReportList(parsed) {
  return (
    Array.isArray(parsed) &&
    parsed.every(
      (r) => r && typeof r === 'object' && typeof r.id === 'string' && typeof r.typeId === 'string'
    )
  );
}

function isValidStringList(parsed) {
  return Array.isArray(parsed) && parsed.every((id) => typeof id === 'string');
}

/**
 * Root state provider orchestrating live telemetry, household profiles, field reports, and AI context.
 * @param {{ children: import('react').ReactNode }} props - Provider child elements.
 * @returns {import('react').ReactElement} Context provider wrapping children.
 */
export function AirWiseProvider({ children }) {
  const [currentLocation, setCurrentLocation] = usePersistedState('airwise_current_location', DEFAULT_COORDS);
  const [communityReports, setCommunityReports] = usePersistedState(
    'airwise_community_reports',
    [],
    isValidReportList
  );
  const [appliedHackIds, setAppliedHackIds] = usePersistedState('airwise_applied_hacks', [], isValidStringList);
  const [adoptedImpactIds, setAdoptedImpactIds] = usePersistedState('airwise_adopted_impact', [], isValidStringList);
  const [notifications, setNotifications] = useState([]);

  const env = useEnvironmentFeed(currentLocation);
  const family = useFamilyProfiles(currentLocation, env.airQuality, env.weather);

  const buildAiContext = useCallback(
    () => buildAirWiseContext({ currentLocation, airQuality: env.airQuality, weather: env.weather, familyMembers: family.familyMembers }),
    [currentLocation, env.airQuality, env.weather, family.familyMembers]
  );

  const chat = useAssistantChat(buildAiContext);

  const selectLocation = useCallback((loc) => {
    setCurrentLocation({ city: loc.city, region: loc.region || loc.formatted || '', latitude: loc.latitude, longitude: loc.longitude });
    setNotifications((prev) => [createNotification(`Switched location to ${loc.city}`, 'Updating live environmental conditions from local monitoring stations.', 'window'), ...prev]);
  }, [setCurrentLocation]);

  const toggleHackApplied = useCallback((id) => setAppliedHackIds((prev) => toggleListItem(prev, id)), [setAppliedHackIds]);
  const toggleImpactAdopted = useCallback((id) => setAdoptedImpactIds((prev) => toggleListItem(prev, id)), [setAdoptedImpactIds]);

  const addCommunityReport = useCallback((input) => {
    const newReport = buildNewReport(input, currentLocation);
    setCommunityReports((prev) => [newReport, ...prev]);
    setNotifications((prev) => [createNotification(`Report submitted: ${newReport.typeLabel}`, `${newReport.zoneName} · ${newReport.locationDetail}`, 'community'), ...prev]);
  }, [currentLocation, setCommunityReports]);

  const toggleConfirmReport = useCallback((id) => setCommunityReports((prev) => updateConfirmationList(prev, id)), [setCommunityReports]);
  const markAllNotificationsRead = useCallback(() => setNotifications((prev) => prev.map((n) => ({ ...n, unread: false }))), []);

  const value = useMemo(() => ({
    currentLocation, ...env, dailyTimeline: env.airQuality?.dailyTimeline || [], ...family,
    indoorHacks: initialIndoorHacks, appliedHackIds, impactActions: initialImpactActions,
    adoptedImpactIds, communityReports, notifications, ...chat,
    selectLocation, toggleHackApplied, toggleImpactAdopted, addCommunityReport, toggleConfirmReport, markAllNotificationsRead,
  }), [currentLocation, env, family, appliedHackIds, adoptedImpactIds, communityReports, notifications, chat, selectLocation, toggleHackApplied, toggleImpactAdopted, addCommunityReport, toggleConfirmReport, markAllNotificationsRead]);

  return <AirWiseContext.Provider value={value}>{children}</AirWiseContext.Provider>;
}
