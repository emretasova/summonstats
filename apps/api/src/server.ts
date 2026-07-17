import { buildApp } from "./app.js";
import { createAccountApiRuntime } from "./account-runtime.js";
import { createLocalRiotApiRuntime } from "./riot-local-runtime.js";

const parsedPort = Number.parseInt(process.env.PORT ?? "3001", 10);
if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65_535) {
  throw new RangeError("PORT must be an integer between 1 and 65535.");
}

const accountRuntime = createAccountApiRuntime();
const riotRuntime = createLocalRiotApiRuntime();
const app = buildApp({
  ...accountRuntime.options,
  ...riotRuntime.options,
  logger: true,
});
app.addHook("onClose", async () => {
  await Promise.all([accountRuntime.close(), riotRuntime.close()]);
});
try {
  await Promise.all([accountRuntime.start(), riotRuntime.start()]);
  await app.listen({ host: riotRuntime.config.listenHost, port: parsedPort });
} catch (error) {
  await app.close();
  throw error;
}
