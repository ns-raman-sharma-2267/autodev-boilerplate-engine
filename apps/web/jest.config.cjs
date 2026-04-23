module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  moduleNameMapper: {
    '^\.\./src/App\\.js$': '<rootDir>/src/App.tsx',
    '^\.\./src/services/apiClient\\.js$': '<rootDir>/src/services/apiClient.ts',
    '^\./utils/(.*)\\.js$': '<rootDir>/test/utils/$1.ts',
    '^\./services/(.*)\\.js$': '<rootDir>/src/services/$1.ts',
    '^\./types/(.*)\\.js$': '<rootDir>/src/types/$1.ts',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.test.json', useESM: true }],
  },
};
