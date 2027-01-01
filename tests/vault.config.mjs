// Real history traversals are asynchronous and need their own browser pages.
import config from './playwright.config.mjs';
export default { ...config, testMatch: 'vault-navigation.spec.mjs' };
