import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AirWiseProvider } from '../src/hooks/AirWiseProvider';
import { DashboardLayout } from '../src/layouts/DashboardLayout';
import { HomePage } from '../src/pages/HomePage';
import { FamilyPage } from '../src/pages/FamilyPage';
import { DailyPlanPage } from '../src/pages/DailyPlanPage';
import { ImpactPage } from '../src/pages/ImpactPage';

function renderApp(initialRoute = '/') {
  return render(
    <AirWiseProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/family" element={<FamilyPage />} />
            <Route path="/daily-plan" element={<DailyPlanPage />} />
            <Route path="/impact" element={<ImpactPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AirWiseProvider>
  );
}

describe('End-to-End User Flows & XSS Safety', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('completes Location Search -> Live Conditions -> Grounded AI Chat flow without provider leaks', async () => {
    const aiRequests = [];
    const fetchMock = vi.fn(async (url, init) => {
      const sUrl = String(url);
      if (sUrl.includes('/api/ai/status')) {
        return { ok: true, json: async () => ({ available: true }) };
      }
      if (sUrl.includes('/api/geocode')) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                id: 'del-1',
                city: 'Delhi',
                region: 'Delhi, India',
                formatted: 'Delhi, DL, India',
                lat: 28.6139,
                lon: 77.209,
                result_type: 'city',
              },
            ],
          }),
        };
      }
      if (sUrl.includes('/api/community-zones')) {
        return { ok: true, json: async () => ({ zones: [] }) };
      }
      if (sUrl.includes('/api/conditions')) {
        const isDelhi = sUrl.includes('28.6139');
        return {
          ok: true,
          json: async () => ({
            aqi: isDelhi ? 242 : 78,
            status: isDelhi ? 'Very Unhealthy' : 'Moderate',
            summary: isDelhi ? 'Severe winter smog.' : 'Moderate conditions.',
            mainPollutant: 'PM2.5',
            pm25: isDelhi ? 115 : 24,
            pm10: isDelhi ? 170 : 42,
            temperature: isDelhi ? 19 : 26,
            humidity: 60,
            windSpeed: 5,
            updatedText: 'Updated just now',
            dataSourceNote: 'Live environmental feed',
            dispersionNote: 'Light wind slows dispersion.',
            bestWindow: { timeRange: '1:00 PM – 4:00 PM', headline: 'Midday dip', suggestedUses: [] },
            dailyTimeline: [],
          }),
        };
      }
      if (sUrl.includes('/api/ai/chat')) {
        const parsed = JSON.parse(init.body);
        aiRequests.push(parsed);
        return {
          ok: true,
          json: async () => ({
            message: `In ${parsed.context.location.name}, AQI is ${parsed.context.airQuality.aqi}. Move exercise indoors.`,
            timestamp: '2026-11-28T06:00:00Z',
          }),
        };
      }
      throw new Error(`Unexpected URL: ${sUrl}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp('/');
    await waitFor(() => expect(screen.getByText('78')).toBeInTheDocument());

    // Open location switcher and pick Delhi
    fireEvent.click(screen.getByRole('button', { name: /change location/i }));
    const searchInput = screen.getByLabelText(/search any city/i);
    fireEvent.change(searchInput, { target: { value: 'delhi' } });
    fireEvent.submit(searchInput.closest('form'));

    const delhiOption = await screen.findByRole('button', { name: /Delhi, DL, India/i });
    fireEvent.click(delhiOption);

    await waitFor(() => expect(screen.getByText('242')).toBeInTheDocument());

    // Ask AI assistant a real question and assert grounded context was passed
    const chatInput = screen.getByLabelText('Ask AirWise AI a question');
    fireEvent.change(chatInput, { target: { value: 'Can I jog outside now?' } });
    fireEvent.submit(chatInput.closest('form'));

    await waitFor(() =>
      expect(screen.getByText(/In Delhi, AQI is 242\. Move exercise indoors\./i)).toBeInTheDocument()
    );
    expect(aiRequests).toHaveLength(1);
    expect(aiRequests[0].context.location.name).toBe('Delhi');
    expect(aiRequests[0].context.airQuality.aqi).toBe(242);
  });

  it('completes Add Family Member -> Personalized Plan -> Daily Plan filter and escapes XSS strings safely', async () => {
    const fetchMock = vi.fn(async (url, init) => {
      const sUrl = String(url);
      if (sUrl.includes('/api/ai/status')) {
        return { ok: true, json: async () => ({ available: true }) };
      }
      if (sUrl.includes('/api/community-zones')) {
        return { ok: true, json: async () => ({ zones: [] }) };
      }
      if (sUrl.includes('/api/conditions')) {
        return {
          ok: true,
          json: async () => ({
            aqi: 175,
            status: 'Unhealthy',
            summary: 'High pollution.',
            mainPollutant: 'PM2.5',
            pm25: 75,
            pm10: 110,
            temperature: 20,
            humidity: 55,
            windSpeed: 6,
            updatedText: 'Updated just now',
            bestWindow: { timeRange: '12:00 PM – 3:00 PM', headline: 'Midday window', suggestedUses: [] },
            dailyTimeline: [
              {
                id: 'slot-morning-peak',
                timeRange: '6:00–9:00 AM',
                level: 'high',
                badgeLabel: 'High pollution',
                headline: 'Keep outdoor exposure low.',
                whatToDo: 'Move workouts indoors.',
                relevantCategories: ['commute', 'fitness', 'senior'],
                audienceTags: ['Seniors'],
              },
            ],
          }),
        };
      }
      if (sUrl.includes('/api/family-plan')) {
        const body = JSON.parse(init.body);
        return {
          ok: true,
          json: async () => ({
            recommendations: body.familyMembers.map((m) => ({
              id: m.id,
              category: 'senior',
              recommendation: `Keep walks indoors until 12 PM for ${m.name}.`,
              why: 'AQI is 175.',
              impactNote: 'Avoids morning inversion.',
            })),
          }),
        };
      }
      throw new Error(`Unexpected URL: ${sUrl}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = renderApp('/family');
    await waitFor(() => expect(screen.getByText(/AQI 175/i)).toBeInTheDocument());

    fireEvent.click(screen.getAllByRole('button', { name: /add family member/i })[0]);
    const xssPayload = '<img src=x onerror=alert(1)>';
    fireEvent.change(screen.getByLabelText(/name \*/i), { target: { value: xssPayload } });
    fireEvent.change(screen.getByLabelText(/^age$/i), { target: { value: '68' } });
    fireEvent.click(screen.getByRole('button', { name: /save & generate guidance/i }));

    await waitFor(() =>
      expect(screen.getByText(/Keep walks indoors until 12 PM/i)).toBeInTheDocument()
    );
    // XSS payload must be rendered as text node, never as an injected <img> element
    expect(container.querySelector('img[onerror]')).toBeNull();

    // Navigate via primary nav link to Daily Plan and verify member filter pill works
    fireEvent.click(screen.getAllByRole('link', { name: /daily plan/i })[0]);
    const memberFilterBtn = await screen.findByRole('button', { name: xssPayload });
    fireEvent.click(memberFilterBtn);
    expect(screen.getByText('Keep outdoor exposure low.')).toBeInTheDocument();

    // Continue to Impact page and verify deterministic swap toggle works
    fireEvent.click(screen.getAllByRole('link', { name: /impact/i })[0]);
    expect(await screen.findByText(/Estimated impact · Qualitative assumptions/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /Toggle Bike → Bus/i }));
    expect(screen.getByText('1 of 6')).toBeInTheDocument();
  });

  it('handles complete degraded scenario when environmental and AI APIs fail while keeping app usable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        const sUrl = String(url);
        if (sUrl.includes('/api/ai/status')) {
          return { ok: true, json: async () => ({ available: false }) };
        }
        if (sUrl.includes('/api/community-zones')) {
          return { ok: false, status: 502, json: async () => ({ error: 'Zone feed offline' }) };
        }
        if (sUrl.includes('/api/conditions')) {
          return { ok: false, status: 502, json: async () => ({ error: 'Telemetry temporarily unavailable' }) };
        }
        return { ok: false, status: 502, json: async () => ({ error: 'AirWise AI unavailable' }) };
      })
    );

    renderApp('/');

    // Explicit error alert displayed, no fake fallback AQI (like 168) rendered
    await waitFor(() =>
      expect(screen.getAllByText(/Telemetry temporarily unavailable/i).length).toBeGreaterThan(0)
    );
    expect(screen.queryByText('168')).not.toBeInTheDocument();

    // Application remains usable: navigate to Daily Plan and Impact
    fireEvent.click(screen.getAllByRole('link', { name: /daily plan/i })[0]);
    expect(await screen.findByText(/Daily forecast timeline is currently unavailable/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('link', { name: /impact/i })[0]);
    expect(await screen.findByText('Impact Summary')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /Toggle Bike → Bus/i }));
    expect(screen.getByText('1 of 6')).toBeInTheDocument();
  });
});
