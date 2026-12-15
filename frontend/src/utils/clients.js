export const EMPTY_CLIENT = { name: '', email: '', website: '', cc: '', language: 'nl' };

export const LANGUAGE_LABELS = { nl: 'Dutch', en: 'English' };
export const LANGUAGE_OPTIONS = Object.entries(LANGUAGE_LABELS);

// "Bit Dynamics (Simon)", or only the name without a website or company.
export const clientLabel = ({ website, name }) => (website ? `${website} (${name})` : name);
