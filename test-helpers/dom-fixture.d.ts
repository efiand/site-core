declare function setupDomFixture(options?: DomFixtureOptions): Window & typeof globalThis;

declare function teardownDomFixture(): void;

export { setupDomFixture, teardownDomFixture };
