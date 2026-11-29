/**
 * Test setup file for Jest
 */

import './__mocks__/dom-helpers';

// jsdom is already set up by jest-environment-jsdom
// Just need to ensure our DOM helpers are loaded

// Mock console methods to reduce noise in tests. The mocks go onto the
// console object itself rather than through the global object, since some
// suites run in the node environment, which has no window.
Object.assign(console, {
	log: jest.fn(),
	warn: jest.fn(),
	error: jest.fn(),
});
