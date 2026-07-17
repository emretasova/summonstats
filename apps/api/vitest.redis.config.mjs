export default {
  test: {
    hookTimeout: 10_000,
    include: ["src/**/*.integration.ts"],
    maxWorkers: 1,
    testTimeout: 15_000,
  },
};
