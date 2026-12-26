import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { initPasswordInput } from '#core/client/components/password-input.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/password-input', () => {
	afterEach(teardownDomFixture);

	test('initPasswordInput переключает type и aria-pressed', () => {
		const window = setupDomFixture();

		window.document.body.innerHTML = /* html */ `
			<div class="password-input" data-component="passwordInput">
				<input type="password" value="secret">
				<button type="button" aria-label="Видимость пароля"></button>
			</div>
		`;

		const containerElement = window.document.querySelector('[data-component="passwordInput"]');
		const inputElement = window.document.querySelector('input');
		const buttonElement = window.document.querySelector('button');
		assert.ok(buttonElement instanceof window.HTMLButtonElement);
		assert.ok(containerElement instanceof window.HTMLElement);
		assert.ok(inputElement instanceof window.HTMLInputElement);

		initPasswordInput(containerElement);
		buttonElement.click();

		assert.equal(inputElement.type, 'text');
		assert.equal(buttonElement.ariaPressed, 'true');

		buttonElement.click();

		assert.equal(inputElement.type, 'password');
		assert.equal(buttonElement.ariaPressed, 'false');
	});
});
