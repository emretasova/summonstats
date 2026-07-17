import { createHash } from "node:crypto";

import type { JobsOptions } from "bullmq";

export const workerQueueNames = [
  "interactive",
  "discovery",
  "ingestion",
  "normalization",
  "analytics",
  "maintenance",
] as const;

export type WorkerQueueName = (typeof workerQueueNames)[number];

export interface JobIdentityInput {
  queue: WorkerQueueName;
  jobType: string;
  subjectScope: string;
  sourceWindow: string;
  methodVersion: string;
}

export interface JobIdentity {
  idempotencyKey: string;
  bullJobId: string;
}

export function createPreparedJobIdentity(idempotencyKey: string): JobIdentity {
  if (!/^[a-f0-9]{64}$/.test(idempotencyKey)) {
    throw new Error(
      "Prepared job idempotency key must be a SHA-256 hex value.",
    );
  }
  return { idempotencyKey, bullJobId: `ss-${idempotencyKey}` };
}

function canonicalIdentity(input: JobIdentityInput): string {
  const parts = [
    input.queue,
    input.jobType,
    input.subjectScope,
    input.sourceWindow,
    input.methodVersion,
  ];

  if (parts.some((part) => part.length === 0)) {
    throw new Error("Every job identity component is required.");
  }

  return JSON.stringify(parts);
}

export function createJobIdentity(input: JobIdentityInput): JobIdentity {
  const idempotencyKey = createHash("sha256")
    .update(canonicalIdentity(input))
    .digest("hex");
  return createPreparedJobIdentity(idempotencyKey);
}

export const defaultJobOptions = {
  attempts: 5,
  backoff: {
    type: "exponential",
    delay: 1_000,
  },
  removeOnComplete: {
    age: 24 * 60 * 60,
    count: 5_000,
  },
  removeOnFail: false,
} satisfies JobsOptions;
