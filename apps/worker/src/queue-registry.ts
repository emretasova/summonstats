import { Queue } from "bullmq";
import type IORedis from "ioredis";

import {
  createJobIdentity,
  createPreparedJobIdentity,
  defaultJobOptions,
  type JobIdentityInput,
  type WorkerQueueName,
  workerQueueNames,
} from "./job-policy";

export interface EnqueueJobInput<
  Data extends Record<string, unknown>,
> extends JobIdentityInput {
  data: Data;
  priority: number;
}

export interface EnqueuedJobReference {
  queue: WorkerQueueName;
  jobId: string;
  idempotencyKey: string;
}

export interface EnqueuePreparedJobInput<Data extends Record<string, unknown>> {
  queue: WorkerQueueName;
  jobType: string;
  idempotencyKey: string;
  methodVersion: string;
  data: Data;
  priority: number;
  deliveryAttempts?: number;
}

export function createQueueRegistry(connection: IORedis) {
  const queues = new Map<WorkerQueueName, Queue>();

  for (const queueName of workerQueueNames) {
    queues.set(
      queueName,
      new Queue(queueName, {
        connection,
        defaultJobOptions,
        prefix: "summonstats",
      }),
    );
  }

  return {
    async enqueue<Data extends Record<string, unknown>>(
      input: EnqueueJobInput<Data>,
    ): Promise<EnqueuedJobReference> {
      if (
        !Number.isInteger(input.priority) ||
        input.priority < 1 ||
        input.priority > 100
      ) {
        throw new Error("Job priority must be an integer from 1 to 100.");
      }

      const queue = queues.get(input.queue);
      if (!queue) {
        throw new Error("Unknown worker queue.");
      }

      const identity = createJobIdentity(input);
      const job = await queue.add(
        input.jobType,
        {
          ...input.data,
          idempotencyKey: identity.idempotencyKey,
          methodVersion: input.methodVersion,
        },
        {
          jobId: identity.bullJobId,
          priority: input.priority,
          deduplication: { id: identity.idempotencyKey },
        },
      );

      return {
        queue: input.queue,
        jobId: job.id ?? identity.bullJobId,
        idempotencyKey: identity.idempotencyKey,
      };
    },

    async enqueuePrepared<Data extends Record<string, unknown>>(
      input: EnqueuePreparedJobInput<Data>,
    ): Promise<EnqueuedJobReference> {
      if (
        !Number.isInteger(input.priority) ||
        input.priority < 1 ||
        input.priority > 100
      ) {
        throw new Error("Job priority must be an integer from 1 to 100.");
      }
      const queue = queues.get(input.queue);
      if (!queue) throw new Error("Unknown worker queue.");
      const deliveryAttempts =
        input.deliveryAttempts ?? defaultJobOptions.attempts;
      if (
        !Number.isInteger(deliveryAttempts) ||
        deliveryAttempts < 1 ||
        deliveryAttempts > 50
      ) {
        throw new Error("Prepared job delivery attempts must be from 1 to 50.");
      }
      const identity = createPreparedJobIdentity(input.idempotencyKey);
      const job = await queue.add(
        input.jobType,
        {
          ...input.data,
          idempotencyKey: identity.idempotencyKey,
          methodVersion: input.methodVersion,
        },
        {
          jobId: identity.bullJobId,
          priority: input.priority,
          deduplication: { id: identity.idempotencyKey },
          attempts: deliveryAttempts,
        },
      );
      return {
        queue: input.queue,
        jobId: job.id ?? identity.bullJobId,
        idempotencyKey: identity.idempotencyKey,
      };
    },

    async close(): Promise<void> {
      await Promise.all([...queues.values()].map((queue) => queue.close()));
    },
  };
}
