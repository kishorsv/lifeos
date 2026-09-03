import { PageHeader } from '@/components/dashboard/common';
import { Copilot } from '@/components/dashboard/Copilot';
import { BrainPanels } from '@/components/dashboard/BrainPanels';

/** LifeOS Brain (FR-01) — copilot + life score + next best actions + weekly review. */
export function Brain() {
  return (
    <>
      <PageHeader
        title="Brain"
        description="One intelligence layer across everything in your LifeOS."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <Copilot />
        <BrainPanels />
      </div>
    </>
  );
}