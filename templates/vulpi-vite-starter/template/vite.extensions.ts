import type { Plugin } from 'vite';

/**
 * Extension point for composable Vite plugin injection.
 *
 * Extensions contribute plugins by shipping a `vite.extensions.ts.append` file.
 */
export const viteExtensionPlugins: Plugin[] = [];
