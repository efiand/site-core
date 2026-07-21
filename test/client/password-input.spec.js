// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { initPasswordInput } from '#core/client/components/password-input.js';

describe('Клиент/password-input', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('initPasswordInput переключает type и aria-pressed', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		window.document.body.innerHTML = /* html */ `
			<div class="password-input" data-component="passwordInput">
				<input type="password" value="secret">
				<button type="button" aria-label="Видимость пароля"></button>
			</div>
		`;

		const inputElement = window.document.querySelector('input');
		const buttonElement = window.document.querySelector('button');

		initPasswordInput(window.document.querySelector('[data-component="passwordInput"]'));
		buttonElement.click();

		assert.equal(inputElement.type, 'text');
		assert.equal(buttonElement.ariaPressed, 'true');

		buttonElement.click();

		assert.equal(inputElement.type, 'password');
		assert.equal(buttonElement.ariaPressed, 'false');
	});
});
