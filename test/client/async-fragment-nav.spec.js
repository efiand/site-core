// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { createAsyncFragmentNav } from '#core/client/components/async-fragment-nav.js';

describe('Клиент/async-fragment-nav', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
		delete globalThis.fetch;
	});

	test('createAsyncFragmentNav загружает fragment и вызывает onNavigate', async () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;
		window.document.title = 'Prefix | Site';

		globalThis.fetch = async () => /** @type {Response} */ ({ text: async () => '<div class="cards">cards</div>' });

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
		init(sectionElement);

		const linkElement = window.document.querySelector('a');
		linkElement.dispatchEvent(new window.Event('click', { cancelable: true }));
		await new Promise((resolve) => setTimeout(resolve, 0));

		const cardsElement = window.document.querySelector('[data-cards]');
		assert.match(cardsElement.innerHTML, /class="cards"/);
		assert.equal(navigated.length, 1);
		assert.match(navigated[0], /\/structure\/1\|/);
	});
});
