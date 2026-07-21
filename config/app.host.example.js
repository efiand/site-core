// @ts-nocheck
import '#common/configure-site.js';
import { renderErrorPage } from '#common/templates/error-page.js';
import { renderLayout } from '#common/templates/layout.js';
import { renderLayoutAdmin } from '#common/templates/layout-admin.js';
import { setSiteConfig } from '#core/common/lib/site-config.js';
import { createRenderPage } from '#core/common/templates/page.js';
import { createHostApp } from '#core/server/lib/create-host-app.js';
import { routes } from '#server/routes/index.js';

setSiteConfig({ routes });

/** @type {(statusCode: number, message: string) => string} */
function renderErrorPageForStatus(statusCode, message) {
	return renderErrorPage(`Ошибка ${statusCode}`, message);
}

const renderPage = createRenderPage({
	adminPathnamePrefix: '/admin',
	defaultOgImage: '/images/og.webp',
	defaultOgImageHeight: 408,
	defaultOgImageWidth: 544,
	renderLayout,
	resolveRenderLayout: (pathname) => (pathname.startsWith('/admin') ? renderLayoutAdmin : renderLayout),
	shouldRenderCookieConsent: (pathname) => !pathname.startsWith('/admin'),
});

const { closeApp, createApp, getAppHost, waitForApp } = createHostApp({
	hasPagesCache: true,
	isJwtAuth: true,
	isPictureProxy: true,
	renderErrorPage: renderErrorPageForStatus,
	renderPage,
});

export { closeApp, createApp, getAppHost, renderPage, waitForApp };
