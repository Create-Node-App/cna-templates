import { invoke } from '@vulpi-apps/api';
import { assertCapabilityDenied, assertIpcCalled, createMockBridge } from '@vulpi-apps/test';
import { render } from 'solid-js/web';
import { afterEach, describe, expect, it } from 'vitest';

import App from './App';

describe('SolidJS Vulpi app', () => {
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
    const dispose = render(() => <App />, container);

    const form = container.querySelector('form')!;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 15));

    expect(container.querySelector('[role="status"]')?.textContent).toBe('Hello, Vulpi!');
    assertIpcCalled(mock, 'app.greet', 'Vulpi');
    dispose();
  });

  it('denies ungranted capabilities fail-closed', async () => {
    const mock = createMockBridge({ 'fs.read': () => 'secret' }, { grantedCapabilities: ['app.greet'] });
    uninstall = mock.install();

    await assertCapabilityDenied(() => invoke('fs.read', '/etc/passwd'), 'fs.read');
  });
});
