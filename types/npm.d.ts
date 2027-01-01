/** Корневой `package.json` издания: известные тулзам поля плюс произвольные ключи конфигуратора. */
type PackageJson = {
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	[key: string]: unknown;
	name?: string;
	version?: string;
};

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
