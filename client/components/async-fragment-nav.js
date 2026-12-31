/// <reference path="../../types/index.d.ts" />

import { trackPageView } from '#core/client/lib/init-yandex-metrika.js';

/** @type {Record<string, string>} */
const cache = {};

/**
 * @param {CreateAsyncFragmentNavOptions} options
 * @returns {ComponentInitiator}
 */
function createAsyncFragmentNav({
	cardsSelector = '[data-cards]',
	fragmentParam = 'fragment',
	linkSelector = '[data-aside] a',
	onNavigate = (href, title) => trackPageView(href, title),
	scrollTarget = true,
	titlePattern = /^.*?(?=s|)/,
}) {
	/**
	 * @param {HTMLAnchorElement | undefined} linkElement
	 * @param {NodeListOf<HTMLAnchorElement>} linkElements
	 * @param {HTMLElement} cardsElement
	 * @param {HTMLElement} element
	 */
	async function updateView(linkElement, linkElements, cardsElement, element) {
		if (!linkElement) {
			return;
		}

		const { href, textContent = '' } = linkElement;
		if (!cache[href]) {
			const cardsTemplate = await fetch(`${href}?${fragmentParam}`).then((res) => res.text());
			cache[href] = /* html */ `
				<h1>${textContent}</h1>
				${cardsTemplate}
			`;
		}

		cardsElement.innerHTML = cache[href];
		if (scrollTarget) {
			element.scrollIntoView();
		}
		document.title = document.title.replace(titlePattern, textContent);
		linkElements.forEach((itemElement) => {
			itemElement.ariaCurrent = itemElement === linkElement ? 'page' : null;
		});
	}

	return function initAsyncFragmentNav(element) {
		const cardsElement = /** @type {HTMLElement} */ (element.querySelector(cardsSelector));
		const linkElements = /** @type {NodeListOf<HTMLAnchorElement>} */ (element.querySelectorAll(linkSelector));

		linkElements.forEach((linkElement, index) => {
			linkElement.addEventListener('click', async (event) => {
				if (event.ctrlKey || linkElement.ariaCurrent) {
					return;
				}

				event.preventDefault();
				await updateView(linkElement, linkElements, cardsElement, element);
				window.history.pushState({ i: index }, '', linkElement.href);
				onNavigate(linkElement.href, document.title);
			});
		});

		window.addEventListener('popstate', async (event) => {
			/** @type {{ i?: number }} */
			const { i = 0 } = event.state || {};
			const linkElement = linkElements[i];
			await updateView(linkElement, linkElements, cardsElement, element);
			if (linkElement) {
				onNavigate(linkElement.href, document.title);
			}
		});
	};
}

export { createAsyncFragmentNav };
