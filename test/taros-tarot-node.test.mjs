import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
const { TarosTarot } = require('../dist/nodes/TarosTarot/TarosTarot.node.js');

function createMockContext(params, httpResponse, { continueOnFail = false } = {}) {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNode: () => ({ name: "Taro's Tarot", type: 'tarosTarot' }),
		getNodeParameter: (name, _index, fallback) =>
			Object.prototype.hasOwnProperty.call(params, name) ? params[name] : fallback,
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequest: async (options) => {
				calls.push(options);
				if (httpResponse instanceof Error) {
					throw httpResponse;
				}
				return httpResponse;
			},
		},
	};
	return { ctx, calls };
}

test('package.json satisfies n8n verified community node requirements', () => {
	assert.equal(pkg.name, 'n8n-nodes-taros-tarot');
	assert.equal(pkg.license, 'MIT');
	assert.equal(pkg.homepage, 'https://tarostarot.com/developers');
	assert.deepEqual(pkg.dependencies, {});
	assert.ok(pkg.keywords.includes('n8n-community-node-package'));
	assert.deepEqual(pkg.n8n.nodes, ['dist/nodes/TarosTarot/TarosTarot.node.js']);
	assert.ok(fs.existsSync(path.resolve('dist/nodes/TarosTarot/tarosTarot.svg')));
});

test('getDailyCard sends optional date and allowReversed query params', async () => {
	const node = new TarosTarot();
	const sample = { slug: 'the-fool', name: 'The Fool', date: '2026-12-08', orientation: 'upright' };
	const { ctx, calls } = createMockContext(
		{ operation: 'getDailyCard', date: '2026-12-08', allowReversed: false },
		sample,
	);

	const [output] = await node.execute.call(ctx);
	assert.equal(calls.length, 1);
	assert.equal(calls[0].method, 'GET');
	assert.equal(calls[0].url, 'https://tarostarot.com/api/v1/daily-card');
	assert.deepEqual(calls[0].qs, { date: '2026-12-08', allowReversed: 'false' });
	assert.deepEqual(output[0].json, sample);
	assert.deepEqual(output[0].pairedItem, { item: 0 });
});

test('getDailyCard omits date when blank and validates malformed date strings', async () => {
	const node = new TarosTarot();
	const { ctx, calls } = createMockContext(
		{ operation: 'getDailyCard', date: '', allowReversed: true },
		{ slug: 'the-star', name: 'The Star' },
	);
	await node.execute.call(ctx);
	assert.deepEqual(calls[0].qs, { allowReversed: 'true' });

	const bad = createMockContext({ operation: 'getDailyCard', date: '12/08/2026', allowReversed: true }, {});
	await assert.rejects(() => node.execute.call(bad.ctx), /YYYY-MM-DD/);
});

test('drawRandomCard calls mode=random with allowReversed', async () => {
	const node = new TarosTarot();
	const sample = { slug: 'ace-of-cups', name: 'Ace of Cups', date: null };
	const { ctx, calls } = createMockContext(
		{ operation: 'drawRandomCard', allowReversed: true },
		sample,
	);

	const [output] = await node.execute.call(ctx);
	assert.equal(calls[0].url, 'https://tarostarot.com/api/v1/daily-card');
	assert.deepEqual(calls[0].qs, { mode: 'random', allowReversed: 'true' });
	assert.deepEqual(output[0].json, sample);
});

test('lookupCardMeaning encodes slug and handles continueOnFail', async () => {
	const node = new TarosTarot();
	const sample = { slug: 'the-high-priestess', name: 'The High Priestess' };
	const { ctx, calls } = createMockContext(
		{ operation: 'lookupCardMeaning', slug: ' The-High-Priestess ' },
		sample,
	);

	const [output] = await node.execute.call(ctx);
	assert.equal(calls[0].url, 'https://tarostarot.com/api/v1/cards/the-high-priestess');
	assert.deepEqual(output[0].json, sample);

	const failCtx = createMockContext(
		{ operation: 'lookupCardMeaning', slug: 'unknown-card' },
		new Error('404 card_not_found'),
		{ continueOnFail: true },
	);
	const [failOut] = await node.execute.call(failCtx.ctx);
	assert.deepEqual(failOut[0].json, { error: '404 card_not_found' });
});
