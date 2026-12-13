import { invoke } from '@vulpi-apps/api';
import { assertCapabilityDenied, assertIpcCalled, createMockBridge } from '@vulpi-apps/test';
import { afterEach, describe, expect, it } from 'vitest';

import { greetNative, mountApp } from './app';

describe('Vanilla Vulpi app', () => {
  let uninstall: (() => void) | undefined;

  afterEach(() => {
    uninstall?.();
    uninstall = undefined;
  });

  it('mounts and invokes app.greet via MockBridge', async () => {
    const mock = createMockBridge(
      {
        'app.greet': (name: unknown) => `Hello, ${String(name || 'Vulpi')}!`,
      },
      { grantedCapabilities: ['app.greet'] },
    );
    uninstall = mock.install();

    const container = document.createElement('div');
    mountApp(container, 'Vanilla Desktop');
    expect(container.querySelector('h1')?.textContent).toBe('Vanilla Desktop');
    expect(await greetNative('Vulpi')).toBe('Hello, Vulpi!');
    assertIpcCalled(mock, 'app.greet', 'Vulpi');
  });

  it('denies ungranted capabilities fail-closed', async () => {
    const mock = createMockBridge({ 'fs.read': () => 'secret' }, { grantedCapabilities: ['app.greet'] });
    uninstall = mock.install();

    await assertCapabilityDenied(() => invoke('fs.read', '/etc/passwd'), 'fs.read');
  });
});
