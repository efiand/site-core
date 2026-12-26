import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { openModal } from '#core/client/components/modal.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/modal', () => {
	afterEach(teardownDomFixture);

	test('openModal добавляет modal в DOM и content в inner', () => {
		const window = setupDomFixture({ html: /* html */ `<div data-layout></div>` });

		const contentElement = window.document.createElement('div');
		contentElement.textContent = 'Modal content';

		openModal(contentElement);

		const modalElement = window.document.querySelector('[data-modal]');
		assert.ok(modalElement instanceof window.HTMLElement);
		assert.notEqual(modalElement.dataset.modalOpen, undefined);
		assert.match(window.document.body.innerHTML, /Modal content/);
	});
});
