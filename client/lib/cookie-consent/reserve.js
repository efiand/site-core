const COOKIE_CONSENT_RESERVE_HEIGHT_VAR = '--cookie-consent-reserve-height';
const LAYOUT_BOTTOM_THRESHOLD = 3;

/** @type {(banner: HTMLElement | null) => void} */
function bindCookieConsentReserve(banner) {
	scheduleLayoutFrame(() => {
		bindCookieConsentReserveObserver(banner);
	});
}

/** @type {(banner: HTMLElement | null) => void} */
function bindCookieConsentReserveObserver(banner) {
	unbindCookieConsentReserveObserver();

	if (!banner || banner.hasAttribute('hidden')) {
		return;
	}

	const layoutElement = getLayoutScrollElement();
	const wasAtBottom = layoutElement ? wasLayoutScrolledToBottom(layoutElement) : false;

	syncCookieConsentReserveHeight(banner);

	if (layoutElement && wasAtBottom) {
		scheduleLayoutFrame(() => {
			restoreLayoutScrollToBottom(layoutElement);
		});
	}

	if (typeof ResizeObserver !== 'undefined') {
		const observer = new ResizeObserver(() => {
			onCookieConsentReserveResize(banner);
		});
		observer.observe(banner);
		window.__siteCoreCookieConsentReserveObserver = observer;
	}

	/** @type {() => void} */
	const resizeHandler = () => {
		onCookieConsentReserveResize(banner);
	};

	window.__siteCoreCookieConsentReserveResizeHandler = resizeHandler;
	window.addEventListener('resize', resizeHandler);
}

/** @type {() => HTMLElement | null} */
function getLayoutScrollElement() {
	return document.querySelector('[data-layout]');
}

/** @type {(banner: HTMLElement) => void} */
function onCookieConsentReserveResize(banner) {
	const layoutElement = getLayoutScrollElement();
	const wasAtBottom = layoutElement ? wasLayoutScrolledToBottom(layoutElement) : false;

	syncCookieConsentReserveHeight(banner);

	if (layoutElement && wasAtBottom) {
		scheduleLayoutFrame(() => {
			restoreLayoutScrollToBottom(layoutElement);
		});
	}
}

/** @type {(element: HTMLElement) => void} */
function restoreLayoutScrollToBottom(element) {
	element.scrollTop = element.scrollHeight - element.clientHeight;
}

/** @type {(callback: FrameRequestCallback) => void} */
function scheduleLayoutFrame(callback) {
	if (typeof requestAnimationFrame === 'function') {
		requestAnimationFrame(callback);
		return;
	}

	setTimeout(callback, 0);
}

/**
 * Пишет `--cookie-consent-reserve-height` = высота баннера.
 * CSS резервирует место через `[data-layout]::after` (увеличивает scrollHeight),
 * а не через padding на scroll-контейнере — иначе при `box-sizing: border-box` сжимается clientHeight и контент подскакивает.
 *
 * @type {(banner: HTMLElement | null) => void}
 */
function syncCookieConsentReserveHeight(banner) {
	if (!banner || banner.hasAttribute('hidden')) {
		document.documentElement.style.removeProperty(COOKIE_CONSENT_RESERVE_HEIGHT_VAR);
		return;
	}

	document.documentElement.style.setProperty(COOKIE_CONSENT_RESERVE_HEIGHT_VAR, `${banner.offsetHeight}px`);
}

/** @type {() => void} */
function unbindCookieConsentReserveObserver() {
	const observer = window.__siteCoreCookieConsentReserveObserver;

	if (observer) {
		observer.disconnect();
		delete window.__siteCoreCookieConsentReserveObserver;
	}

	const resizeHandler = window.__siteCoreCookieConsentReserveResizeHandler;

	if (resizeHandler) {
		window.removeEventListener('resize', resizeHandler);
		delete window.__siteCoreCookieConsentReserveResizeHandler;
	}

	document.documentElement.style.removeProperty(COOKIE_CONSENT_RESERVE_HEIGHT_VAR);
}

/** @type {(element: HTMLElement, threshold?: number) => boolean} */
function wasLayoutScrolledToBottom(element, threshold = LAYOUT_BOTTOM_THRESHOLD) {
	return element.scrollTop >= element.scrollHeight - element.clientHeight - threshold;
}

export {
	COOKIE_CONSENT_RESERVE_HEIGHT_VAR,
	bindCookieConsentReserve,
	bindCookieConsentReserveObserver,
	getLayoutScrollElement,
	restoreLayoutScrollToBottom,
	scheduleLayoutFrame,
	syncCookieConsentReserveHeight,
	unbindCookieConsentReserveObserver,
	wasLayoutScrolledToBottom,
};
