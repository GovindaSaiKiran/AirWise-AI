import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AqiOverviewCard } from '../src/components/AqiOverviewCard';
import { ChatMarkdown } from '../src/components/ChatMarkdown';
import { Modal } from '../src/components/Modal';
import { AiAssistantPanel } from '../src/components/AiAssistantPanel';
import { FamilyPage } from '../src/pages/FamilyPage';
import { DailyPlanPage } from '../src/pages/DailyPlanPage';
import { AirWiseContext } from '../src/hooks/airWiseContext';

function renderWithStore(ui, overrides = {}) {
  const value = {
    currentLocation: { city: 'Delhi', region: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
    airQuality: null,
    weather: null,
    isLoadingConditions: false,
    conditionsError: null,
    familyMembers: [],
    isGeneratingPlan: false,
    assistantMessages: [],
    isAssistantThinking: false,
    isAiAvailable: true,
    sendAssistantMessage: vi.fn(),
    clearAssistantMessages: vi.fn(),
    saveFamilyMember: vi.fn(),
    removeFamilyMember: vi.fn(),
    ...overrides,
  };
  return {
    ...render(<AirWiseContext.Provider value={value}>{ui}</AirWiseContext.Provider>),
    store: value,
  };
}

describe('AirWise UI Components', () => {
  it('renders honest error state in AqiOverviewCard without fake fallback numbers', () => {
    const onRefresh = vi.fn();
    render(
      <AqiOverviewCard
        airQuality={null}
        location={{ city: 'Delhi' }}
        isLoading={false}
        error="Telemetry temporarily offline"
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByText('Telemetry temporarily offline')).toBeInTheDocument();
    expect(screen.queryByText('168')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('sanitizes unsafe javascript: links in ChatMarkdown while preserving safe https links', () => {
    render(
      <ChatMarkdown
        content={
          '### Advice\n- Check [Air Guide](https://example.com/guide)\n- Ignore [Bad Link](javascript:alert(1))'
        }
      />
    );

    const safeLink = screen.getByRole('link', { name: 'Air Guide' });
    expect(safeLink).toHaveAttribute('href', 'https://example.com/guide');
    expect(screen.queryByRole('link', { name: 'Bad Link' })).not.toBeInTheDocument();
    expect(screen.getByText('Bad Link')).toBeInTheDocument();
  });

  it('enforces accessible dialog semantics and Escape dismissal on Modal', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={onClose} title="Select Location" subtitle="Pick a city">
        <button type="button">Inside Action</button>
      </Modal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps input focus stable across keystrokes even when parent passes inline onClose', () => {
    function ControlledSearchModal() {
      const [query, setQuery] = useState('');
      return (
        <Modal isOpen={true} onClose={() => {}} title="Select Location">
          <button type="button">GPS</button>
          <input
            aria-label="Search city"
            data-autofocus="true"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Modal>
      );
    }

    render(<ControlledSearchModal />);
    const input = screen.getByLabelText('Search city');
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'd' } });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'de' } });
    fireEvent.change(input, { target: { value: 'delhi' } });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('delhi');
  });

  it('renders AiAssistantPanel strictly branded as AirWise AI with zero LLM provider leaks', () => {
    const { container, store } = renderWithStore(
      <AiAssistantPanel isOpen={true} onClose={vi.fn()} />,
      {
        assistantMessages: [
          { id: 'u1', sender: 'user', content: 'Can I jog now?' },
          { id: 'a1', sender: 'ai', content: 'Wait until **12:00 PM** when dispersion improves.' },
        ],
      }
    );

    expect(container.textContent).not.toMatch(/gemini|openai|groq|anthropic|qwen|claude/i);
    const input = screen.getByLabelText('Ask AirWise AI a question');
    fireEvent.change(input, { target: { value: 'What about evening walk?' } });
    fireEvent.submit(input.closest('form'));
    expect(store.sendAssistantMessage).toHaveBeenCalledWith('What about evening walk?');
  });

  it('renders FamilyPage safely when airQuality is still loading and validates required name', async () => {
    renderWithStore(<FamilyPage />, { airQuality: null });
    expect(screen.getByText(/Delhi · Loading live AQI/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /add family member/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /save & generate guidance/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/please enter a name/i);
  });

  it('renders AiAssistantPanel error retry flow and suggestion quick-ask buttons', () => {
    const { store } = renderWithStore(<AiAssistantPanel isOpen={true} onClose={vi.fn()} />, {
      assistantMessages: [
        {
          id: 'err-1',
          sender: 'ai',
          isError: true,
          retryText: 'Should I open windows?',
          content: "I couldn't reach AirWise AI right now.",
        },
      ],
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/Assistant unavailable/i);
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(store.sendAssistantMessage).toHaveBeenCalledWith('Should I open windows?', {
      isRetry: true,
    });
  });

  it('filters DailyPlanPage timeline dynamically for user-added family members', () => {
    renderWithStore(<DailyPlanPage />, {
      airQuality: {
        bestWindow: { timeRange: '12:00 PM – 3:00 PM', why: 'Midday solar mixing.' },
      },
      familyMembers: [
        {
          id: 'fam-asha',
          name: 'Asha',
          age: 64,
          commute: 'None',
          outdoorActivity: '',
          category: 'senior',
        },
      ],
      dailyTimeline: [
        {
          id: 'slot-commute',
          timeRange: '9:00 AM–12:00 PM',
          level: 'moderate',
          badgeLabel: 'Moderate',
          headline: 'Transit guidance',
          whatToDo: 'Take metro',
          relevantCategories: ['commute'],
          audienceTags: ['Commuters'],
        },
        {
          id: 'slot-senior',
          timeRange: '12:00–3:00 PM',
          level: 'better',
          badgeLabel: 'Better window',
          headline: 'Short senior walk',
          whatToDo: 'Walk briefly around noon',
          relevantCategories: ['senior', 'home'],
          audienceTags: ['Seniors'],
        },
      ],
    });

    expect(screen.getByText('Transit guidance')).toBeInTheDocument();
    expect(screen.getByText('Short senior walk')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Asha' }));
    expect(screen.queryByText('Transit guidance')).not.toBeInTheDocument();
    expect(screen.getByText('Short senior walk')).toBeInTheDocument();
  });

  it('displays planError banner with Retry button on FamilyPage when plan generation fails', () => {
    const refreshAiFamilyPlan = vi.fn();
    renderWithStore(<FamilyPage />, {
      airQuality: { aqi: 185 },
      planError: 'Unable to update personalized recommendations right now.',
      refreshAiFamilyPlan,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/unable to update personalized/i);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(refreshAiFamilyPlan).toHaveBeenCalledTimes(1);
  });
});
