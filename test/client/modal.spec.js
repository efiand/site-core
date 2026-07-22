// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { openModal } from '#core/client/components/modal.js';

describe('Клиент/modal', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('openModal добавляет modal в DOM и content в inner', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;
		window.document.body.innerHTML = /* html */ `<div data-layout></div>`;

		const contentElement = window.document.createElement('div');
		contentElement.textContent = 'Modal content';

		openModal(contentElement);

		const modalElement = window.document.querySelector('[data-modal]');
		assert.notEqual(modalElement?.dataset.modalOpen, undefined);
		assert.match(window.document.body.innerHTML, /Modal content/);
	});
});
