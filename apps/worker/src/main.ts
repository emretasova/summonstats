import {
  createPrivacyWorkerRuntime,
  type PrivacyWorkerEvent,
} from "./privacy-runtime.js";
import {
  createLocalRiotWorkerRuntime,
  type LocalRiotWorkerEvent,
} from "./riot-local-runtime.js";

function writeEvent(event: PrivacyWorkerEvent | LocalRiotWorkerEvent) {
  process.stdout.write(`${JSON.stringify(event)}\n`);
}

const runtime = createPrivacyWorkerRuntime(process.env, {
  observer: writeEvent,
});
const riotRuntime = createLocalRiotWorkerRuntime(process.env, {
  observer: writeEvent,
});
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await Promise.all([runtime.close(), riotRuntime.close()]);
}

process.once("SIGINT", () => void close());
process.once("SIGTERM", () => void close());

try {
  await Promise.all([runtime.start(), riotRuntime.start()]);
} catch (error) {
  await close();
  throw error;
}
