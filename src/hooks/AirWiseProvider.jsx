import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AirWiseContext } from './airWiseContext';
import { usePersistedState } from './usePersistedState';
import { getAirQuality, getConditions } from '../services/airQualityService';
import { getWeather } from '../services/weatherService';
import { getCommunityZones } from '../services/communityService';
import { generateFamilyPlan, getAiStatus, sendMessage as sendAiMessage } from '../services/aiService';
import { buildAirWiseContext } from '../utils/aiContextBuilder';
import { initialIndoorHacks } from '../data/recommendations';
import { initialImpactActions } from '../data/impact';
import { getAvatarPalette } from '../data/family';
import { reportTypes } from '../data/community';

const DEFAULT_COORDS = {
  city: 'Hyderabad',
  region: 'Telangana, India',
  latitude: 17.385,
  longitude: 78.4867,
};

/**
 * Root state provider managing environmental telemetry, household state, and AI copilot context.
 */
export function AirWiseProvider({ children }) {
  const [currentLocation, setCurrentLocation] = usePersistedState(
    'airwise_current_location',
    DEFAULT_COORDS
  );
  const [communityReports, setCommunityReports] = usePersistedState(
    'airwise_community_reports',
    []
  );
  const [familyMembers, setFamilyMembers] = usePersistedState(
    'airwise_family_members',
    []
  );
  const [appliedHackIds, setAppliedHackIds] = usePersistedState(
    'airwise_applied_hacks',
    []
  );
  const [adoptedImpactIds, setAdoptedImpactIds] = usePersistedState(
    'airwise_adopted_impact',
    []
  );

  const [airQuality, setAirQuality] = useState(null);
  const [weather, setWeather] = useState(null);
  const [isLoadingConditions, setIsLoadingConditions] = useState(true);
  const [conditionsError, setConditionsError] = useState(null);

  const [communityZones, setCommunityZones] = useState([]);
  const [isLoadingZones, setIsLoadingZones] = useState(false);
  const [zonesError, setZonesError] = useState(null);

  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState(null);

  const [assistantMessages, setAssistantMessages] = useState([]);
  const [isAssistantThinking, setIsAssistantThinking] = useState(false);
  const [isAiAvailable, setIsAiAvailable] = useState(null);
  const [notifications, setNotifications] = useState([]);

  const envAbortRef = useRef(null);
  const generatingPlanRef = useRef(false);

  useEffect(() => {
    let active = true;
    getAiStatus().then((available) => {
      if (active) setIsAiAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const buildAiContext = useCallback(
    () => buildAirWiseContext({ currentLocation, airQuality, weather, familyMembers }),
    [currentLocation, airQuality, weather, familyMembers]
  );

  const fetchLiveEnvironment = useCallback(async (loc) => {
    if (envAbortRef.current) {
      envAbortRef.current.abort();
    }
    const controller = new AbortController();
    envAbortRef.current = controller;

    setIsLoadingConditions(true);
    setConditionsError(null);
    setIsLoadingZones(true);
    setZonesError(null);

    try {
      const { airQuality: aqData, weather: wxData } = await getConditions(
        loc.latitude,
        loc.longitude,
        controller.signal
      );

      if (!controller.signal.aborted) {
        setAirQuality(aqData);
        setWeather(wxData);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setConditionsError(err.message || 'Unable to load real-time air quality data.');
      setAirQuality(null);
      setWeather(null);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingConditions(false);
      }
    }

    try {
      const zones = await getCommunityZones(loc.latitude, loc.longitude, controller.signal);
      if (!controller.signal.aborted) {
        setCommunityZones(zones);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setZonesError(err.message || 'Unable to load neighborhood monitoring zones.');
      setCommunityZones([]);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingZones(false);
      }
    }
  }, []);

  useEffect(() => {
    if (currentLocation?.latitude == null || currentLocation?.longitude == null) {
      return undefined;
    }
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        fetchLiveEnvironment(currentLocation);
      }
    });
    return () => {
      cancelled = true;
      if (envAbortRef.current) {
        envAbortRef.current.abort();
      }
    };
  }, [currentLocation, fetchLiveEnvironment]);

  const refreshConditions = useCallback(
    () => fetchLiveEnvironment(currentLocation),
    [fetchLiveEnvironment, currentLocation]
  );

  const refreshAiFamilyPlan = useCallback(async () => {
    if (!airQuality || familyMembers.length === 0 || generatingPlanRef.current) return;
    generatingPlanRef.current = true;
    setIsGeneratingPlan(true);
    setPlanError(null);

    try {
      const result = await generateFamilyPlan({
        context: buildAiContext(),
        familyMembers,
      });

      if (Array.isArray(result.recommendations) && result.recommendations.length > 0) {
        setFamilyMembers((prev) =>
          prev.map((member) => {
            const match = result.recommendations.find((r) => r.id === member.id);
            if (!match) return member;
            return {
              ...member,
              planStatus: 'ready',
              category: match.category || member.category || 'home',
              recommendation: match.recommendation || member.recommendation,
              why: match.why || member.why,
              impactNote: match.impactNote || member.impactNote,
            };
          })
        );
      }
    } catch (err) {
      console.warn('Unable to update personalized family plan:', err?.message || err);
      setPlanError('Unable to update personalized recommendations right now.');
      setFamilyMembers((prev) =>
        prev.map((member) =>
          member.planStatus === 'pending' || member.recommendation?.startsWith('Preparing')
            ? {
              ...member,
              planStatus: 'error',
              recommendation: 'Personalized guidance temporarily unavailable. Click Refresh AI plan to retry.',
              why: 'Live recommendation update could not be completed.',
              impactNote: 'Retry once AirWise AI reconnects.',
            }
            : member
        )
      );
    } finally {
      generatingPlanRef.current = false;
      setIsGeneratingPlan(false);
    }
  }, [airQuality, familyMembers, buildAiContext, setFamilyMembers]);

  useEffect(() => {
    if (!airQuality || familyMembers.length === 0) return undefined;
    const needsGeneration = familyMembers.some(
      (m) => m.planStatus === 'pending' || !m.recommendation
    );
    if (!needsGeneration) return undefined;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        refreshAiFamilyPlan();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [airQuality, familyMembers, refreshAiFamilyPlan]);

  const selectLocation = useCallback((loc) => {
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
  }, [setCurrentLocation]);

  const toggleFamilyAdopted = useCallback((memberId) => {
    setFamilyMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, adopted: !m.adopted } : m))
    );
  }, [setFamilyMembers]);

  const saveFamilyMember = useCallback(async (memberInput) => {
    setFamilyMembers((prev) => {
      if (memberInput.id) {
        return prev.map((m) =>
          m.id === memberInput.id
            ? {
              ...m,
              ...memberInput,
              planStatus: 'pending',
              recommendation: 'Preparing updated guidance…',
            }
            : m
        );
      }

      const palette = getAvatarPalette(prev.length);
      const newMember = {
        id: `fam-${Date.now()}`,
        name: memberInput.name.trim(),
        age: Number(memberInput.age) || 30,
        occupation: memberInput.occupation?.trim() || 'Family member',
        commute: memberInput.commute?.trim() || 'None',
        outdoorActivity: memberInput.outdoorActivity?.trim() || '',
        preferences: memberInput.preferences?.trim() || '',
        ...palette,
        category: 'home',
        planStatus: 'pending',
        recommendation: 'Preparing personalized guidance…',
        why: 'Evaluating current air quality and weather for this routine.',
        impactNote: 'Exposure guidance updating.',
        adopted: false,
      };
      return [...prev, newMember];
    });
  }, [setFamilyMembers]);

  const removeFamilyMember = useCallback((memberId) => {
    setFamilyMembers((prev) => prev.filter((m) => m.id !== memberId));
  }, [setFamilyMembers]);

  const toggleHackApplied = useCallback((hackId) => {
    setAppliedHackIds((prev) =>
      prev.includes(hackId) ? prev.filter((id) => id !== hackId) : [...prev, hackId]
    );
  }, [setAppliedHackIds]);

  const toggleImpactAdopted = useCallback((impactId) => {
    setAdoptedImpactIds((prev) =>
      prev.includes(impactId) ? prev.filter((id) => id !== impactId) : [...prev, impactId]
    );
  }, [setAdoptedImpactIds]);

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

  const toggleConfirmReport = useCallback((reportId) => {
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
  }, [setCommunityReports]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const sendAssistantMessage = useCallback(
    async (text, { isRetry = false } = {}) => {
      const trimmed = text.trim();
      if (!trimmed || isAssistantThinking) return;

      const priorValidHistory = assistantMessages
        .filter((m) => !m.isError && m.content)
        .slice(-10)
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.content,
        }));

      if (isRetry) {
        setAssistantMessages((prev) => prev.filter((m) => !m.isError));
      } else {
        const userMsg = {
          id: `msg-user-${Date.now()}`,
          sender: 'user',
          content: trimmed,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setAssistantMessages((prev) => [...prev.filter((m) => !m.isError), userMsg]);
      }

      setIsAssistantThinking(true);

      try {
        const reply = await sendAiMessage({
          message: trimmed,
          history: priorValidHistory,
          context: buildAiContext(),
        });

        setIsAiAvailable(true);
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `msg-ai-${Date.now()}`,
            sender: 'ai',
            content: reply.message,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } catch (err) {
        console.warn('AirWise AI chat request failed:', err?.message || err);
        setIsAiAvailable(false);
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `msg-err-${Date.now()}`,
            sender: 'ai',
            isError: true,
            retryText: trimmed,
            content: "I couldn't reach AirWise AI right now.\n\nPlease try again in a moment.",
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } finally {
        setIsAssistantThinking(false);
      }
    },
    [assistantMessages, isAssistantThinking, buildAiContext]
  );

  const clearAssistantMessages = useCallback(() => {
    setAssistantMessages([]);
  }, []);

  const value = useMemo(
    () => ({
      currentLocation,
      airQuality,
      weather,
      isLoadingConditions,
      conditionsError,
      dailyTimeline: airQuality?.dailyTimeline || [],
      communityZones,
      isLoadingZones,
      zonesError,
      familyMembers,
      isGeneratingPlan,
      planError,
      indoorHacks: initialIndoorHacks,
      appliedHackIds,
      impactActions: initialImpactActions,
      adoptedImpactIds,
      communityReports,
      notifications,
      assistantMessages,
      isAssistantThinking,
      isAiAvailable,
      selectLocation,
      refreshConditions,
      refreshAiFamilyPlan,
      toggleFamilyAdopted,
      saveFamilyMember,
      removeFamilyMember,
      toggleHackApplied,
      toggleImpactAdopted,
      addCommunityReport,
      toggleConfirmReport,
      markAllNotificationsRead,
      sendAssistantMessage,
      clearAssistantMessages,
    }),
    [
      currentLocation,
      airQuality,
      weather,
      isLoadingConditions,
      conditionsError,
      communityZones,
      isLoadingZones,
      zonesError,
      familyMembers,
      isGeneratingPlan,
      planError,
      appliedHackIds,
      adoptedImpactIds,
      communityReports,
      notifications,
      assistantMessages,
      isAssistantThinking,
      isAiAvailable,
      selectLocation,
      refreshConditions,
      refreshAiFamilyPlan,
      toggleFamilyAdopted,
      saveFamilyMember,
      removeFamilyMember,
      toggleHackApplied,
      toggleImpactAdopted,
      addCommunityReport,
      toggleConfirmReport,
      markAllNotificationsRead,
      sendAssistantMessage,
      clearAssistantMessages,
    ]
  );

  return <AirWiseContext.Provider value={value}>{children}</AirWiseContext.Provider>;
}
