// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { initSubmitter } from '#core/client/components/submitter.js';

describe('Клиент/submitter', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('initSubmitter ставит aria-disabled при submit', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		window.document.body.innerHTML = /* html */ `
			<form>
				<button type="submit" data-component="submitter">Save</button>
			</form>
		`;

		const buttonElement = window.document.querySelector('button');
		initSubmitter(buttonElement);
		window.document.querySelector('form').dispatchEvent(new window.Event('submit'));

		assert.equal(buttonElement.getAttribute('aria-disabled'), 'true');
		assert.notEqual(buttonElement.dataset.loading, undefined);
	});
});
