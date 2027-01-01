// What a page imports from SvelteKit's browser side (`$app/forms`, `$app/navigation`), for the tests that render a page in a run started at this repository's
// root: see `pageCompilers` in `vitest.projects.ts`. A page is rendered there on the server alone, where no form is sent and nothing is reloaded, so none of
// these is ever called; a call is a mistake of the test and says so.
const onlyInABrowser = (): never => {
	throw new Error('This is a stand-in for the browser side of SvelteKit: nothing calls it while a page is rendered on the server.');
};
export { onlyInABrowser as enhance, onlyInABrowser as invalidateAll };
