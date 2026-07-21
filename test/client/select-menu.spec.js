// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { initSelectMenu } from '#core/client/components/select-menu.js';

describe('Клиент/select-menu', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('initSelectMenu меняет location при change', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		/** @type {string | undefined} */
		let nextHref;
		Object.defineProperty(window, 'location', {
			configurable: true,
			value: {
				get href() {
					return nextHref ?? 'http://localhost/';
				},
				set href(value) {
					nextHref = value;
				},
				pathname: '/',
			},
		});

		window.document.body.innerHTML = /* html */ `
			<select data-component="selectMenu" data-endpoint="/admin/recipes">
				<option value="">—</option>
				<option value="42">Recipe</option>
			</select>
		`;

		const selectElement = window.document.querySelector('select');
		initSelectMenu(selectElement);
		selectElement.value = '42';
		selectElement.dispatchEvent(new window.Event('change'));

		assert.equal(nextHref, '/admin/recipes/42');
	});
});
