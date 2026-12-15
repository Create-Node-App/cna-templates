import { invoke, isBridgeAvailable } from '@vulpi-apps/api';

export async function greetNative(name: string): Promise<string> {
  if (!isBridgeAvailable()) {
    return 'Preview mode: Hello, ' + (name || 'Vulpi') + '!';
  }
  return invoke<string>('app.greet', name);
}

export function mountApp(root: HTMLElement, title = 'Vulpi App'): void {
  const heading = document.createElement('h1');
  heading.textContent = title;

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Invoke app.greet';

  const status = document.createElement('p');
  status.setAttribute('role', 'status');

  button.addEventListener('click', () => {
    void greetNative('Vulpi').then((msg) => {
      status.textContent = msg;
    });
  });

  root.replaceChildren(heading, button, status);
}
