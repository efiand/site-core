/// <reference path="../../types/index.d.ts" />

declare function createEditorInit(options?: CreateEditorInitOptions): (target: HTMLElement) => Promise<void>;

export { createEditorInit };
