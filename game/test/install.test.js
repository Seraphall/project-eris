import assert from 'node:assert/strict';
import test from 'node:test';
import { MANIFEST } from '../vite.config.js';

test('the installed game has an address of its own, next to other games on the same site', () => {
  const start = new URL(MANIFEST.start_url, 'https://example.github.io/project-eris/manifest.webmanifest').href;
  const id = MANIFEST.id ? new URL(MANIFEST.id, new URL(start).origin).href : start;      // how browsers work it out
  assert.equal(id, 'https://example.github.io/project-eris/');
});
