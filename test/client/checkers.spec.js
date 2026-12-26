import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { initCheckers } from '#core/client/components/checkers.js';
import { setupDomFixture, teardownDomFixture } from '#core/test-helpers/dom-fixture.js';

describe('Клиент/checkers', () => {
	afterEach(teardownDomFixture);

	test('initCheckers открывает modal по кнопке', () => {
		const window = setupDomFixture();

		window.document.body.innerHTML = /* html */ `
			<div data-layout></div>
			<div data-component="checkers" data-checkers="recipes">
				<div class="checkers__list">Checkers content</div>
			</div>
			<button type="button" data-checkers-open="recipes">Open</button>
		`;

		const checkersElement = window.document.querySelector('[data-component="checkers"]');
		const buttonElement = window.document.querySelector('[data-checkers-open="recipes"]');
		assert.ok(checkersElement instanceof window.HTMLElement);
		assert.ok(buttonElement instanceof window.HTMLElement);
		const innerElement = checkersElement.firstElementChild;

		initCheckers(checkersElement);
		buttonElement.click();

		assert.equal(checkersElement.contains(innerElement), false);
		assert.match(window.document.body.innerHTML, /Checkers content/);
	});
});
