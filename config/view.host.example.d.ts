declare global {
	interface LayoutData {
		/** Пример host-only поля; поле из чужого consumer-проекта сюда не переносится */
		isFeatureEnabled?: boolean;
	}
}

export {};
