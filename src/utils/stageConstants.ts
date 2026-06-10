export const PIPELINE_STAGES = [
  'Approved',
  'Link Sent',
  'Slot Picked',
  'Interview Scheduled',
  'Waiting',
  'Pending Feedback',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

/** Stages Conductor writes back to Notion at key moments */
export const NOTION_WRITABLE_STAGES: PipelineStage[] = [
  'Interview Scheduled',
  'Waiting',
  'Pending Feedback',
];

export const APPROVAL_TRIGGER_STAGE: PipelineStage = 'Approved';

export function isPipelineStage(value: string): value is PipelineStage {
  return (PIPELINE_STAGES as readonly string[]).includes(value);
}
