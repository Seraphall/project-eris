// Everything a hidden area grows can be selected, not only a few of it
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

globalThis.matchMedia ??= () => ({ matches: false });
const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();       // the sound's timer would keep the test from ending
const { sower } = await import('../src/areas/view.js'), part = () => [[new T.BoxGeometry(), '#fff', {}]], spots = [...Array(17)].map((_, i) => [i, 0, 0, 1, 0]);

test('every plant that is drawn is a target, and only while it can be seen', () => {
  const sow = sower(new T.Group(), { thirstbulb: part() }), lay = sow('dripstar', spots, part()); sow('thirstbulb', spots);
  const of = id => sow.targets.filter(t => t.id === id), on = id => of(id).filter(t => t.on).length;
  assert.deepEqual(of('dripstar').map(t => t.x), spots.map(s => s[0])); assert.equal(on('dripstar'), 17); assert.equal(on('thirstbulb'), 17);
  lay.grow(0); assert.equal(on('dripstar'), 0); lay.grow(1); assert.equal(on('dripstar'), 17);
  assert.ok(of('thirstbulb').every(t => t.tucked) && of('dripstar').every(t => !t.tucked));       // nothing leads the player into an area for a plant that grows outside too
});
test('a picked plant sags and stands up again', () => {
  const sow = sower(new T.Group()), lay = sow('dripstar', spots, part()), m = new T.Matrix4(), size = () => (lay.all[0].getMatrixAt(3, m), m.elements[5]);
  sow.targets[3].pick(false); assert.ok(size() < .7); sow.targets[3].pick(true); assert.equal(size(), 1);
});
