import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { getSiteConfig, setSiteConfig } from '#core/common/lib/site-config.js';
import { renderDocumentTitle } from '#core/common/templates/document-title.js';

describe('Общее/site-config', () => {
	beforeEach(() => {
		setSiteConfig({ projectTitle: 'example' });
	});

	afterEach(() => {
		setSiteConfig({ projectTitle: '' });
	});

	test('getSiteConfig возвращает текущее состояние', () => {
		assert.strictEqual(getSiteConfig().projectTitle, 'example');
	});

	test('setSiteConfig подмешивает частичное состояние', () => {
		setSiteConfig({ projectTitle: 'host' });
		assert.strictEqual(getSiteConfig().projectTitle, 'host');
	});
});

describe('Общее/document-title', () => {
	beforeEach(() => {
		setSiteConfig({ projectTitle: 'example' });
	});

	afterEach(() => {
		setSiteConfig({ projectTitle: '' });
	});

	test('Склеивает части и projectTitle через |', () => {
		assert.strictEqual(renderDocumentTitle(['Услуга']), 'Услуга | example');
	});

	test('Без частей возвращает только projectTitle', () => {
		assert.strictEqual(renderDocumentTitle(), 'example');
		assert.strictEqual(renderDocumentTitle([]), 'example');
	});

	test('Склеивает несколько частей перед projectTitle', () => {
		assert.strictEqual(renderDocumentTitle(['Раздел', 'Подраздел']), 'Раздел | Подраздел | example');
	});
});
