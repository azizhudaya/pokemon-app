/** @type {import('jest').Config} */
const config = {
  testEnvironment: "jsdom",
  // UI tests render long lists; the 5s default fails on a busy machine or CI runner.
  testTimeout: 20000,
  setupFilesAfterEnv: ["<rootDir>/src/test-utils/jest-setup.ts"],
  transform: {
    "^.+\\.(ts|tsx)$": [
      "ts-jest",
      {
        tsconfig: {
          jsx: "react-jsx",
          esModuleInterop: true,
          module: "commonjs",
          moduleResolution: "node",
          target: "ES2020",
          strict: true,
        },
      },
    ],
  },
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testMatch: ["<rootDir>/src/**/*.test.(ts|tsx)"],
};

module.exports = config;
