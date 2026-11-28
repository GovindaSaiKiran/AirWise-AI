import { useCallback, useEffect, useRef, useState } from 'react';
import { usePersistedState } from './usePersistedState';
import { generateFamilyPlan } from '../services/aiService';
import { getAvatarPalette } from '../data/family';

function buildNewMember(input, index) {
  return {
    id: `fam-${Date.now()}`,
    name: input.name.trim(),
    age: Number(input.age) || 30,
    occupation: input.occupation?.trim() || 'Family member',
    commute: input.commute?.trim() || 'None',
    outdoorActivity: input.outdoorActivity?.trim() || '',
    preferences: input.preferences?.trim() || '',
    ...getAvatarPalette(index),
    category: 'home',
    planStatus: 'pending',
    recommendation: 'Preparing personalized guidance…',
    why: 'Evaluating current air quality and weather for this routine.',
    impactNote: 'Exposure guidance updating.',
    adopted: false,
  };
}

/**
 * Hook managing household family profiles and automated AI plan generation.
 */
import { buildAirWiseContext } from '../utils/aiContextBuilder';

export function useFamilyProfiles(currentLocation, airQuality, weather) {
  const [familyMembers, setFamilyMembers] = usePersistedState('airwise_family_members', []);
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
  }, [currentLocation, airQuality, weather, familyMembers, setFamilyMembers]);

  useEffect(() => {
    if (!airQuality || familyMembers.length === 0) return undefined;
    const needsGeneration = familyMembers.some((m) => m.planStatus === 'pending' || !m.recommendation);
    if (!needsGeneration) return undefined;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) refreshAiFamilyPlan();
    });
    return () => {
      cancelled = true;
    };
  }, [airQuality, familyMembers, refreshAiFamilyPlan]);

  const toggleFamilyAdopted = useCallback((memberId) => {
    setFamilyMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, adopted: !m.adopted } : m))
    );
  }, [setFamilyMembers]);

  const saveFamilyMember = useCallback(async (memberInput) => {
    setFamilyMembers((prev) => {
      if (!memberInput.id) return [...prev, buildNewMember(memberInput, prev.length)];
      return prev.map((m) =>
        m.id === memberInput.id
          ? { ...m, ...memberInput, planStatus: 'pending', recommendation: 'Preparing updated guidance…' }
          : m
      );
    });
  }, [setFamilyMembers]);

  const removeFamilyMember = useCallback((memberId) => {
    setFamilyMembers((prev) => prev.filter((m) => m.id !== memberId));
  }, [setFamilyMembers]);

  return {
    familyMembers,
    isGeneratingPlan,
    planError,
    refreshAiFamilyPlan,
    toggleFamilyAdopted,
    saveFamilyMember,
    removeFamilyMember,
  };
}
