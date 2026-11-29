import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePersistedState } from './usePersistedState';
import { generateFamilyPlan } from '../services/aiService';
import { getAvatarPalette } from '../data/family';
import { buildAirWiseContext } from '../utils/aiContextBuilder';
import { createUniqueId } from '../utils/idGenerator';

function parseMemberAge(rawAge, fallbackAge = 30) {
  const trimmed = String(rawAge ?? '').trim();
  if (!trimmed) return fallbackAge;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallbackAge;
}

function buildNewMember(input, index) {
  return {
    id: createUniqueId('fam'),
    name: String(input.name || '').trim(),
    age: parseMemberAge(input.age, 30),
    occupation: String(input.occupation || '').trim() || 'Family member',
    commute: String(input.commute || '').trim() || 'None',
    outdoorActivity: String(input.outdoorActivity || '').trim(),
    preferences: String(input.preferences || '').trim(),
    ...getAvatarPalette(index),
    category: 'home',
    planStatus: 'pending',
    recommendation: 'Preparing personalized guidance…',
    why: 'Evaluating current air quality and weather for this routine.',
    impactNote: 'Exposure guidance updating.',
    adopted: false,
  };
}

function normalizeEditedMember(existing, input) {
  return {
    ...existing,
    name: input.name !== undefined ? String(input.name).trim() || existing.name : existing.name,
    age: parseMemberAge(input.age, existing.age),
    occupation:
      input.occupation !== undefined
        ? String(input.occupation).trim() || 'Family member'
        : existing.occupation,
    commute:
      input.commute !== undefined ? String(input.commute).trim() || 'None' : existing.commute,
    outdoorActivity:
      input.outdoorActivity !== undefined
        ? String(input.outdoorActivity).trim()
        : existing.outdoorActivity,
    preferences:
      input.preferences !== undefined ? String(input.preferences).trim() : existing.preferences,
    planStatus: 'pending',
    recommendation: 'Preparing updated guidance…',
  };
}

function markMemberError(member, why) {
  return {
    ...member,
    planStatus: 'error',
    recommendation: 'Personalized guidance temporarily unavailable. Click Refresh AI plan to retry.',
    why,
    impactNote: 'Retry once AirWise AI reconnects.',
  };
}

function applyRecommendationsToMembers(prev, recommendations) {
  const recList = Array.isArray(recommendations) ? recommendations : [];
  return prev.map((member) => {
    const match = recList.find((r) => r.id === member.id);
    if (match) {
      return {
        ...member,
        planStatus: 'ready',
        category: match.category || member.category || 'home',
        recommendation: match.recommendation || member.recommendation,
        why: match.why || member.why,
        impactNote: match.impactNote || member.impactNote,
      };
    }
    if (member.planStatus === 'pending' || member.recommendation?.startsWith('Preparing')) {
      return markMemberError(member, 'No matching recommendation was returned for this profile.');
    }
    return member;
  });
}

function isValidFamilyArray(parsed) {
  return (
    Array.isArray(parsed) &&
    parsed.every(
      (m) =>
        m &&
        typeof m === 'object' &&
        typeof m.id === 'string' &&
        typeof m.name === 'string' &&
        m.name.trim().length > 0
    )
  );
}

/**
 * Hook managing household family profiles and automated AI plan generation.
 * @param {{ city: string, region?: string, latitude: number, longitude: number }} currentLocation - Active location.
 * @param {object | null} airQuality - Current live air quality payload.
 * @param {object | null} weather - Current live weather payload.
 * @returns {{
 *   familyMembers: Array<object>,
 *   isGeneratingPlan: boolean,
 *   planError: string | null,
 *   refreshAiFamilyPlan: () => Promise<void>,
 *   toggleFamilyAdopted: (memberId: string) => void,
 *   saveFamilyMember: (memberInput: object) => void,
 *   removeFamilyMember: (memberId: string) => void
 * }} Household family state and CRUD/plan actions.
 */
export function useFamilyProfiles(currentLocation, airQuality, weather) {
  const [familyMembers, setFamilyMembers] = usePersistedState(
    'airwise_family_members',
    [],
    isValidFamilyArray
  );
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState(null);
  const generatingPlanRef = useRef(false);

  const refreshAiFamilyPlan = useCallback(async () => {
    if (!airQuality || familyMembers.length === 0 || generatingPlanRef.current) return;
    generatingPlanRef.current = true;
    setIsGeneratingPlan(true);
    setPlanError(null);

    try {
      const context = buildAirWiseContext({ currentLocation, airQuality, weather, familyMembers });
      const result = await generateFamilyPlan({ context, familyMembers });
      setFamilyMembers((prev) => applyRecommendationsToMembers(prev, result?.recommendations));
    } catch (err) {
      console.warn('Unable to update personalized family plan:', err?.message || err);
      setPlanError('Unable to update personalized recommendations right now.');
      setFamilyMembers((prev) =>
        prev.map((member) =>
          member.planStatus === 'pending' || member.recommendation?.startsWith('Preparing')
            ? markMemberError(member, 'Live recommendation update could not be completed.')
            : member
        )
      );
    } finally {
      generatingPlanRef.current = false;
      setIsGeneratingPlan(false);
    }
  }, [currentLocation, airQuality, weather, familyMembers, setFamilyMembers]);

  useEffect(() => {
    if (!airQuality || familyMembers.length === 0) return undefined;
    const needsGeneration = familyMembers.some(
      (m) => m.planStatus === 'pending' || !m.recommendation
    );
    if (!needsGeneration) return undefined;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) refreshAiFamilyPlan();
    });
    return () => {
      cancelled = true;
    };
  }, [airQuality, familyMembers, refreshAiFamilyPlan]);

  const toggleFamilyAdopted = useCallback(
    (memberId) => {
      setFamilyMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, adopted: !m.adopted } : m))
      );
    },
    [setFamilyMembers]
  );

  const saveFamilyMember = useCallback(
    (memberInput) => {
      setFamilyMembers((prev) => {
        if (!memberInput.id) return [...prev, buildNewMember(memberInput, prev.length)];
        return prev.map((m) =>
          m.id === memberInput.id ? normalizeEditedMember(m, memberInput) : m
        );
      });
    },
    [setFamilyMembers]
  );

  const removeFamilyMember = useCallback(
    (memberId) => {
      setFamilyMembers((prev) => prev.filter((m) => m.id !== memberId));
    },
    [setFamilyMembers]
  );

  return useMemo(
    () => ({
      familyMembers, isGeneratingPlan, planError,
      refreshAiFamilyPlan, toggleFamilyAdopted, saveFamilyMember, removeFamilyMember,
    }),
    [familyMembers, isGeneratingPlan, planError, refreshAiFamilyPlan, toggleFamilyAdopted, saveFamilyMember, removeFamilyMember]
  );
}
