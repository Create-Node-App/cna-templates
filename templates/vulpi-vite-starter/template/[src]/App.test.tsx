import { fireEvent, render, waitFor } from '@testing-library/react';
import { invoke } from '@vulpi-apps/api';
import { assertCapabilityDenied, assertIpcCalled, createMockBridge } from '@vulpi-apps/test';
import { afterEach, describe, expect, it } from 'vitest';

import App from './App';

describe('App', () => {
  let uninstall: (() => void) | undefined;

  afterEach(() => {
    uninstall?.();
    uninstall = undefined;
  });

  it('invokes app.greet through the Vulpi bridge', async () => {
    const mock = createMockBridge(
      {
        'app.greet': (name: unknown) => `Hello, ${String(name || 'Vulpi')}!`,
        'os.info': JSON.stringify({ os_name: 'linux', arch: 'amd64', cpu_cores: 8 }),
      },
      {
        grantedCapabilities: ['app.greet', 'os.info'],
      },
    );
    uninstall = mock.install();

    const { getByRole, getByText } = render(<App />);
    fireEvent.click(getByRole('button', { name: /Invoke app\.greet/i }));

    await waitFor(() => {
      expect(getByText('Hello, Vulpi!')).toBeInTheDocument();
    });
    assertIpcCalled(mock, 'app.greet', 'Vulpi');
  });

  it('denies ungranted IPC capabilities fail-closed', async () => {
    const mock = createMockBridge(
      {
        'fs.read': () => 'secret',
      },
      {
        grantedCapabilities: ['app.greet'],
      },
    );
    uninstall = mock.install();

    await assertCapabilityDenied(() => invoke('fs.read', '/etc/passwd'), 'fs.read');
  });
});
