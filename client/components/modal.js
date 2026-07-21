/** @type {Record<string, () => void>} */
const closeByModalId = {};

/** @type {HTMLElement | null} */
let modalElement = null;

/** @type {HTMLElement | null} */
let innerElement = null;

function close() {
	delete modalElement?.dataset.modalOpen;
	delete innerElement?.dataset.modalFullWidth;

	if (innerElement?.lastElementChild) {
		const {
			dataset: { modalId = '' },
		} = /** @type {HTMLElement} */ (innerElement.lastElementChild);

		innerElement.lastElementChild.remove();
		closeByModalId[modalId]?.();
	}

	document.removeEventListener('keydown', onKeydown);
	const layoutElement = getLayoutElement();
	if (layoutElement) {
		layoutElement.inert = false;
	}
}

/** @type {() => HTMLElement | null} */
function getLayoutElement() {
	return document.querySelector('[data-layout]');
}

function init() {
	document.body.insertAdjacentHTML('beforeend', renderModal());

	modalElement = /** @type {HTMLElement} */ (document.querySelector('[data-modal]'));
	innerElement = /** @type {HTMLElement} */ (modalElement?.querySelector('[data-modal-inner]'));
	modalElement?.addEventListener('click', onModalClick);
}

/** @param {KeyboardEvent} event */
function onKeydown(event) {
	if (event.key.startsWith('Esc')) {
		event.preventDefault();
		close();
	}
}

/** @param {PointerEvent} event */
function onModalClick({ target }) {
	if (!(target instanceof HTMLElement)) {
		return;
	}

	if (target.dataset.modal !== undefined || target.dataset.modalClose !== undefined) {
		close();
	}
}

/** @type {(element: HTMLElement, isFullWidth?: boolean, onClose?: () => void) => void} */
function openModal(element, isFullWidth = false, onClose) {
	if (!modalElement) {
		init();
	}

	const { modalId = '' } = element.dataset;
	if (modalId && onClose && !closeByModalId[modalId]) {
		closeByModalId[modalId] = onClose;
	}

	const layoutElement = getLayoutElement();
	if (layoutElement) {
		layoutElement.inert = true;
	}
	innerElement?.append(element);
	if (isFullWidth && innerElement) {
		innerElement.dataset.modalFullWidth = '';
	}
	document.addEventListener('keydown', onKeydown);
	if (modalElement) {
		modalElement.dataset.modalOpen = '';
	}
}

function renderModal() {
	return /* html */ `
		<div class="modal" data-modal>
			<div class="modal__inner" data-modal-inner>
				<button class="modal__close" type="button" aria-label="Закрыть окно" data-modal-close></button>
			</div>
		</div>
	`;
}

export { openModal };
