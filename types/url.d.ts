type EmailParams = {
	body?: string;
	email?: string;
	subject: string;
};

// Контакт рендерит согласие и передаёт ему `linkClassName`, поэтому принимает и поля согласия.
// Литерал объекта идёт первым: `check-type-order` читает члены только когда тело начинается сразу
// после `=` — в `X = PrivacyMailtoConsentOptions & { … }` порядок полей не проверяется.
type MailtoContactOptions = {
	body?: string;
	contactLabel?: string;
	subject: string;
} & PrivacyMailtoConsentOptions;

type PrivacyMailtoConsentOptions = {
	linkClassName?: string;
};
