import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createAsyncFragmentNav } from '#core/client/components/async-fragment-nav.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/async-fragment-nav', () => {
	// Заглушку сети снимаем после теста: настоящий `fetch` в Node есть.
	const originalFetch = globalThis.fetch;

	afterEach(() => {
		teardownDomFixture();
		globalThis.fetch = originalFetch;
	});

	test('createAsyncFragmentNav загружает fragment и вызывает onNavigate', async () => {
		const window = setupDomFixture();
		window.document.title = 'Prefix | Site';

		globalThis.fetch = async () => new Response('<div class="cards">cards</div>');

		/** @type {string[]} */
		const navigated = [];
		const init = createAsyncFragmentNav({
			onNavigate: (href, title) => {
				navigated.push(`${href}|${title}`);
			},
			titlePattern: /^Prefix \| /,
		});

		window.document.body.innerHTML = /* html */ `
			<section data-aside>
				<a href="/structure/1">Salads</a>
				<div data-cards></div>
			</section>
		`;

		const sectionElement = window.document.querySelector('section');
		assert.ok(sectionElement instanceof window.HTMLElement);
		init(sectionElement);

		const linkElement = window.document.querySelector('a');
		assert.ok(linkElement instanceof window.HTMLElement);
		linkElement.dispatchEvent(new window.Event('click', { cancelable: true }));
		await new Promise((resolve) => setTimeout(resolve, 0));

		const cardsElement = window.document.querySelector('[data-cards]');
		assert.ok(cardsElement instanceof window.HTMLElement);
		assert.match(cardsElement.innerHTML, /class="cards"/);
		assert.equal(navigated.length, 1);
		assert.match(navigated[0], /\/structure\/1\|/);
	});
});
