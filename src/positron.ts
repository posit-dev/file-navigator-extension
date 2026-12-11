// Positron's API, when running in Positron. Only the types come from `@posit-dev/positron`: its
// `tryAcquirePositronApi()` just calls the global `acquirePositronApi` that Positron injects into
// the extension host, so this does the same rather than bundle the package.
import type { PositronApi } from "@posit-dev/positron";

export type { PositronApi };

/** The Positron API, or undefined when not running in Positron (as in VS Code). */
export function getPositronApi(): PositronApi | undefined {
	try {
		return typeof acquirePositronApi === "function" ? acquirePositronApi() : undefined;
	} catch {
		return undefined;
	}
}
