/** The icon beside the address bar has no menu: it always opens the settings, and the bar there leads to what is new. */
export async function pressIcon(): Promise<void> {
  const { updateReady } = (await chrome.storage.local.get('updateReady')) as { updateReady?: string }
  // The dot on the icon is there for an update that waits, so the press shows the button that installs it.
  if (updateReady) await chrome.tabs.create({ url: chrome.runtime.getURL('dist/options.html#about') })
  else await chrome.runtime.openOptionsPage()
}
