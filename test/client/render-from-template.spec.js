import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { renderFromTemplate } from '#core/client/lib/render-from-template.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/render-from-template', () => {
	afterEach(teardownDomFixture);

	test('renderFromTemplate создаёт первый элемент из template', () => {
		setupDomFixture();

		const element = renderFromTemplate('<span class="item">Hello</span>');

		assert.equal(element.tagName, 'SPAN');
		assert.equal(element.className, 'item');
		assert.equal(element.textContent, 'Hello');
	});
});
