import { fireEvent, render, waitFor } from '@testing-library/react';
import { invoke } from '@vulpi-apps/api';
import { assertCapabilityDenied, assertIpcCalled, createMockBridge } from '@vulpi-apps/test';
import { afterEach, describe, expect, it } from 'vitest';

import HomePage from './page';

describe('Next.js static export Vulpi app', () => {
  let uninstall: (() => void) | undefined;

  afterEach(() => {
    uninstall?.();
    uninstall = undefined;
  });

  it('invokes app.greet via MockBridge', async () => {
    const mock = createMockBridge(
      {
        'app.greet': (name: unknown) => `Hello, ${String(name || 'Vulpi')}!`,
      },
      { grantedCapabilities: ['app.greet'] },
    );
    uninstall = mock.install();

    const { getByRole, getByText } = render(<HomePage />);
    fireEvent.click(getByRole('button', { name: /Invoke app\.greet/i }));

    await waitFor(() => {
      expect(getByText('Hello, Vulpi!')).toBeInTheDocument();
    });
    assertIpcCalled(mock, 'app.greet', 'Vulpi');
  });

  it('denies ungranted capabilities fail-closed', async () => {
    const mock = createMockBridge({ 'fs.read': () => 'secret' }, { grantedCapabilities: ['app.greet'] });
    uninstall = mock.install();

    await assertCapabilityDenied(() => invoke('fs.read', '/etc/passwd'), 'fs.read');
  });
});
