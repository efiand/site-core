#!/usr/bin/env node

import { runCssStructureCheck } from './lib/check-css-structure.js';

// Собственные файлы ядро правит у себя: на хосте они приходят symlink'ом postinstall.
// Классы `tox-*` — DOM стороннего редактора в `blocks/editor.core.css`; своим блоком
// они быть не могут, и это единственная поправка, которую ядро делает к общим правилам.
process.exit(
	runCssStructureCheck(process.cwd(), {
		allowedClasses: ['tox', 'tox-tinymce', 'tox-toolbar', 'tox-toolbar__primary'],
		includeCoreFiles: true,
	}),
);
