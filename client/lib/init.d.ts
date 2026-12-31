/// <reference path="../../types/index.d.ts" />

declare function initComponents(dict: Record<string, ComponentInitiator>): void;
declare function initElements(selector: string, initItem: ComponentInitiator): void;

export { initComponents, initElements };
