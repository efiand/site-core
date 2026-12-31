type SiteCoreGitPin = {
	owner: string;
	repo: string;
	tag: string;
};

/** Запись `packages` lockfileVersion 3 про wasm-обёртку rolldown и её подпакеты. */
type WasmLockEntry = {
	dependencies?: Record<string, string>;
	version?: string;
};
