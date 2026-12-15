export const EMPTY_CLIENT = { name: '', email: '', website: '', cc: '', language: 'nl' };

export const LANGUAGE_LABELS = { nl: 'Dutch', en: 'English' };

// "Bit Dynamics (Simon)", or only the name without a website or company.
export const clientLabel = ({ website, name }) => (website ? `${website} (${name})` : name);
