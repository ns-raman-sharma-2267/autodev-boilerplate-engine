module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^\.\./src/(.*)\\.js$': '<rootDir>/src/$1.ts',
    '^\./utils/(.*)\\.js$': '<rootDir>/test/utils/$1.ts',
    '^\./(config|controllers|errors|middleware|models|repositories|routes|schemas|services)/(.*)\\.js$':
      '<rootDir>/src/$1/$2.ts',
    '^\.\./(config|controllers|errors|middleware|models|repositories|routes|schemas|services)/(.*)\\.js$':
      '<rootDir>/src/$1/$2.ts',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.test.json', useESM: true }],
  },
};
