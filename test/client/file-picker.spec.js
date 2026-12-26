import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { initFilePicker } from '#core/client/components/file-picker.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/file-picker', () => {
	afterEach(teardownDomFixture);

	test('initFilePicker выставляет data-has-preview и --preview-image', () => {
		const window = setupDomFixture();

		globalThis.URL.createObjectURL = () => 'blob:test';

		window.document.body.innerHTML = /* html */ `
			<label class="image-picker" data-component="filePicker">
				<input type="file" accept="image/*">
			</label>
		`;

		const labelElement = window.document.querySelector('[data-component="filePicker"]');
		const inputElement = window.document.querySelector('input');
		assert.ok(labelElement instanceof window.HTMLElement);
		assert.ok(inputElement instanceof window.HTMLInputElement);
		initFilePicker(labelElement);

		const file = new window.Blob(['data'], { type: 'image/png' });
		Object.defineProperty(inputElement, 'files', { value: [file] });
		inputElement.dispatchEvent(new window.Event('change', { bubbles: true }));

		assert.notEqual(labelElement.dataset.hasPreview, undefined);
		assert.match(labelElement.style.getPropertyValue('--preview-image'), /blob:test/);
	});
});
