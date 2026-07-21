// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { initFilePicker } from '#core/client/components/file-picker.js';

describe('Клиент/file-picker', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('initFilePicker выставляет data-has-preview и --preview-image', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		globalThis.URL.createObjectURL = () => 'blob:test';

		window.document.body.innerHTML = /* html */ `
			<label class="image-picker" data-component="filePicker">
				<input type="file" accept="image/*">
			</label>
		`;

		const labelElement = window.document.querySelector('[data-component="filePicker"]');
		const inputElement = window.document.querySelector('input');
		initFilePicker(labelElement);

		const file = new window.Blob(['data'], { type: 'image/png' });
		Object.defineProperty(inputElement, 'files', { value: [file] });
		inputElement.dispatchEvent(new window.Event('change', { bubbles: true }));

		assert.notEqual(labelElement.dataset.hasPreview, undefined);
		assert.match(labelElement.style.getPropertyValue('--preview-image'), /blob:test/);
	});
});
