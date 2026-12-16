import assert from 'node:assert';
import { describe, it, mock } from 'node:test';

import { setTracingDisabled } from '@openai/agents';

import { handleAppMentioned } from '../../../listeners/events/app-mentioned.js';
import { say, scripted } from '../../fake-model.js';

setTracingDisabled(true);

describe('handleAppMentioned', () => {
  it('runs the agent without a user token', async (t) => {
    const model = scripted(t, () => say("Here's the runbook."));
    const streamer = {
      append: mock.fn(async () => {}),
      stop: mock.fn(async () => {}),
    };

    await handleAppMentioned(
      /** @type {any} */ ({
        client: {},
        context: {
          userId: 'U123',
        },
        event: {
          channel: 'C123',
          text: '<@B123> is there a runbook for deploys?',
          ts: '1700000000.000100',
        },
        logger: { error: mock.fn() },
        say: mock.fn(),
        sayStream: () => streamer,
        setStatus: mock.fn(),
      }),
    );

    assert.ok(JSON.stringify(model.inputs[0]).includes('is there a runbook for deploys?'));
    assert.ok(!JSON.stringify(model.inputs[0]).includes('<@B123>'));
    assert.deepStrictEqual(streamer.append.mock.calls[0].arguments[0], {
      markdown_text: "Here's the runbook.",
    });
  });

  it('ignores mentions from bots', async (t) => {
    const model = scripted(t, () => say('Hi.'));
    const sayFn = mock.fn();
    const setStatus = mock.fn();
    const streamer = {
      append: mock.fn(async () => {}),
      stop: mock.fn(async () => {}),
    };

    await handleAppMentioned(
      /** @type {any} */ ({
        client: {},
        context: {
          userId: 'U123',
        },
        event: {
          bot_id: 'B456',
          channel: 'C123',
          text: '<@B123> hello',
          ts: '1700000000.000100',
        },
        logger: { error: mock.fn() },
        say: sayFn,
        sayStream: () => streamer,
        setStatus,
      }),
    );

    assert.strictEqual(model.inputs.length, 0);
    assert.strictEqual(sayFn.mock.callCount(), 0);
    assert.strictEqual(setStatus.mock.callCount(), 0);
    assert.strictEqual(streamer.append.mock.callCount(), 0);
  });
});
