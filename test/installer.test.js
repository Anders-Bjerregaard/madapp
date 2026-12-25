// Hvornår beskeden "Læg appen på hjemmeskærmen" skal vises.

import test from 'node:test';
import assert from 'node:assert/strict';

// installer.js bruger skærmens byggeklodser; her prøves kun den rene regel.
globalThis.document ??= { createElement: () => ({}) };
const { kanInstalleres } = await import('../js/installer.js');

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

test('beskeden vises i Safari på iPhone og iPad', () => {
  assert.equal(kanInstalleres({ userAgent: IPHONE, platform: 'iPhone', maxTouchPoints: 5 }), true);
  assert.equal(kanInstalleres({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 5 }), true, 'en iPad kalder sig en Mac');
});

test('beskeden vises ikke, når appen er åbnet fra hjemmeskærmen', () => {
  assert.equal(kanInstalleres({ userAgent: IPHONE, platform: 'iPhone', maxTouchPoints: 5, standalone: true }), false);
  assert.equal(kanInstalleres({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 5, standalone: true }), false);
});

test('beskeden vises ikke på computer og Android', () => {
  assert.equal(kanInstalleres({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 0 }), false);
  assert.equal(kanInstalleres({ userAgent: WINDOWS, platform: 'Win32', maxTouchPoints: 10 }), false);
  assert.equal(kanInstalleres({ userAgent: ANDROID, platform: 'Linux armv81', maxTouchPoints: 5 }), false);
  assert.equal(kanInstalleres(), false);
});
