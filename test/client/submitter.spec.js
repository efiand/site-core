import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { initSubmitter } from '#core/client/components/submitter.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/submitter', () => {
	afterEach(teardownDomFixture);

	test('initSubmitter ставит aria-disabled при submit', () => {
		const window = setupDomFixture();

		window.document.body.innerHTML = /* html */ `
			<form>
				<button type="submit" data-component="submitter">Save</button>
			</form>
		`;

		const buttonElement = window.document.querySelector('button');
		const formElement = window.document.querySelector('form');
		assert.ok(buttonElement instanceof window.HTMLButtonElement);
		assert.ok(formElement instanceof window.HTMLFormElement);
		initSubmitter(buttonElement);
		formElement.dispatchEvent(new window.Event('submit'));

		assert.equal(buttonElement.getAttribute('aria-disabled'), 'true');
		assert.notEqual(buttonElement.dataset.loading, undefined);
	});
});
