import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { App } from '../App.tsx';
import { SettingsForm } from '../components/SettingsForm.tsx';

for (const auto of [true, false]) {
  test(`phase transitions with automatic start ${auto ? 'on' : 'off'}`, async t => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const ticks = new Map();
    let id = 0;
    globalThis.window = {
      setInterval(fn, ms) {
        assert.equal(ms, 1000);
        ticks.set(++id, fn);
        return id;
      },
    };
    t.mock.method(globalThis, 'clearInterval', key => ticks.delete(key));
    const key = process.env.API_KEY;
    delete process.env.API_KEY;
    let view;
    t.after(async () => {
      await act(async () => view?.unmount());
      delete globalThis.window;
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
      if (key !== undefined) process.env.API_KEY = key;
    });
    await act(async () => { view = create(React.createElement(App)); });
    const click = fn => act(async () => { fn(); });
    const toggle = () => click(view.root.findAllByType('button').find(b => b.props.onClick.name === 'toggleTimer').props.onClick);
    const tick = async seconds => {
      for (let i = 0; i < seconds; i++) {
        assert.equal(ticks.size, 1);
        await click(ticks.values().next().value);
      }
    };
    const displayed = time => assert.ok(view.root.findAll(node => node.children.includes(time)).length, time);
    await click(view.root.findByProps({ title: 'Settings' }).props.onClick);
    await click(() => view.root.findByType(SettingsForm).props.onSave({
      work: 1, breakTime: 2, sound: false, autoStartBreak: auto, autoStartWork: auto,
    }));
    await toggle();
    await tick(60);
    displayed('02:00');
    assert.equal(ticks.size, auto ? 1 : 0);
    if (!auto) await toggle();
    await tick(1);
    displayed('01:59');
    await toggle();
    assert.equal(ticks.size, 0);
    await toggle();
    await tick(119);
    displayed('01:00');
    assert.equal(ticks.size, auto ? 1 : 0);
    if (auto) {
      await tick(1);
      displayed('00:59');
    }
  });
}
