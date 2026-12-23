'use client';

// The settings of the next practice test (WSZ-058): how many questions, for which license, worked out or looked up, on which topics,
// and when the answers show. Nothing changes in the test on show until the button is pressed.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { BUTTON_PRIMARY, FIELD_LABEL, Segmented } from '@/components/look/Form';
import { COUNTS } from '@/lib/practice/settings';
import type { TestSettings } from '@/lib/practice/settings';
import { TOPICS } from '@/lib/practice/types';
import type { TopicId } from '@/lib/practice/types';

export type Reveal = 'each' | 'end';
export type NextTest = Omit<TestSettings, 'seed'> & { reveal: Reveal };

const TOPIC =
  'flex h-11 cursor-pointer select-none items-center rounded-[6px] border border-cut-rule-dark px-3.5 font-display text-[15px] font-semibold text-ink hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-ink';

export function TestSettingsForm({ start, busy, onStart, children }: { start: NextTest; busy: boolean; onStart: (next: NextTest) => void; children?: ReactNode }) {
  const [next, setNext] = useState(start);
  const set = (part: Partial<NextTest>) => setNext((was) => ({ ...was, ...part }));
  const toggle = (id: TopicId) => set({ topics: next.topics.includes(id) ? next.topics.filter((t) => t !== id) : [...next.topics, id] });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onStart(next);
      }}
    >
      <div className="flex flex-wrap gap-x-9 gap-y-5">
        <Segmented name="test-count" legend="Questions" value={String(next.count)} options={COUNTS.map((c) => ({ value: String(c), label: c }))} onChange={(v) => set({ count: Number(v) })} />
        <Segmented
          name="test-level"
          legend="Exam"
          value={next.level}
          options={[
            { value: 'journeyman', label: 'Journeyman' },
            { value: 'master', label: 'Master' },
          ]}
          onChange={(level) => set({ level })}
        />
        <Segmented
          name="test-kinds"
          legend="Kind"
          value={next.kinds}
          options={[
            { value: 'both', label: 'Mixed' },
            { value: 'calc', label: 'Calculations' },
            { value: 'code', label: 'Code look-ups' },
          ]}
          onChange={(kinds) => set({ kinds })}
        />
        <Segmented
          name="test-reveal"
          legend="Show answers"
          value={next.reveal}
          options={[
            { value: 'each', label: 'After each question' },
            { value: 'end', label: 'At the end' },
          ]}
          onChange={(reveal) => set({ reveal })}
        />
      </div>
      <fieldset className="mt-5">
        <legend className={FIELD_LABEL}>Topics</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="relative">
            <input type="checkbox" className="peer sr-only" checked={next.topics.length === 0} onChange={() => set({ topics: [] })} />
            <span className={TOPIC}>All</span>
          </label>
          {TOPICS.map((t) => (
            <label key={t.id} className="relative">
              {/* the build's link check reads the topics that a #topics= link may name from these */}
              <input type="checkbox" name="test-topics" value={t.id} className="peer sr-only" checked={next.topics.includes(t.id)} onChange={() => toggle(t.id)} />
              <span className={TOPIC}>{t.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="submit" className={BUTTON_PRIMARY} aria-disabled={busy}>
          Start a new test
        </button>
        {children}
      </div>
    </form>
  );
}
