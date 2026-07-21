// @ts-nocheck
import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { Window } from 'happy-dom';
import { renderFromTemplate } from '#core/client/lib/render-from-template.js';

describe('Клиент/render-from-template', () => {
	afterEach(() => {
		delete globalThis.window;
		delete globalThis.document;
	});

	test('renderFromTemplate создаёт первый элемент из template', () => {
		const window = new Window();
		globalThis.window = window;
		globalThis.document = window.document;

		const element = renderFromTemplate('<span class="item">Hello</span>');

		assert.equal(element.tagName, 'SPAN');
		assert.equal(element.className, 'item');
		assert.equal(element.textContent, 'Hello');
	});
});
