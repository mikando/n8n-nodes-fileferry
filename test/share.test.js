'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { FileFerry } = require('../dist/nodes/FileFerry/FileFerry.node');
const { FileFerryOAuth2Api } = require('../dist/credentials/FileFerryOAuth2Api.credentials');

function run(items, request, keepGoing = false) {
  return new FileFerry().execute.call({
    getInputData: () => items,
    getNode: () => ({ name: 'FileFerry', type: 'n8n-nodes-fileferry.fileFerry' }),
    getNodeParameter: (key, index) => ({ binaryPropertyName: 'attachment', keepForDays: 1, options: {}, ...items[index] })[key],
    continueOnFail: () => keepGoing,
    helpers: {
      assertBinaryData(index, field) {
        assert.equal(field, 'attachment');
        return { fileName: 'Report.pdf', mimeType: 'application/pdf' };
      },
      getBinaryDataBuffer: async index => Buffer.from(items[index].data ?? '%PDF-test'),
      httpRequestWithAuthentication: request,
    },
  });
}

test('uploads binary and optional fields as multipart and pairs every result with its input', async () => {
  let index = 0;
  const output = await run([{}, { keepForDays: 365, options: { password: 'sample', logoUri: 'https://example.org/logo.png' } }],
    async (credential, request) => {
      assert.equal(credential, new FileFerryOAuth2Api().name);
      assert.equal(request.url, 'https://file-ferry-api.tinysmartapps.com/api/fileferry/n8n/files/share');
      const body = await new Response(request.body, { headers: request.headers }).formData();
      const file = body.get('file');
      assert.equal(file.name, 'Report.pdf');
      assert.equal(file.type, 'application/pdf');
      assert.equal(await file.text(), '%PDF-test');
      assert.equal(body.get('keepForDays'), index ? '365' : '1');
      assert.equal(body.get('password'), index ? 'sample' : null);
      assert.equal(body.get('logoUri'), index ? 'https://example.org/logo.png' : null);
      return { downloadUrl: 'https://example.org/' + index++ };
    });
  assert.deepEqual(output[0], [0, 1].map(item => ({ json: { downloadUrl: 'https://example.org/' + item }, pairedItem: { item } })));
});

test('rejects invalid retention, logo settings and empty files before upload', async () => {
  const items = [{ keepForDays: 0 }, { keepForDays: 366 }, { keepForDays: 1.5 }, { data: '' },
    { options: { logoUri: 'https://example.org/logo' } }, { options: { password: 'sample', logoUri: 'http://example.org/logo' } }];
  let uploads = 0;
  const [output] = await run(items, () => { uploads++; }, true);
  assert.equal(uploads, 0);
  assert.equal(output.length, items.length);
  assert.ok(output.every((item, index) => item.json.error && item.pairedItem.item === index));
});

test('reports a failed upload or missing link', async () => {
  await assert.rejects(run([{}], async () => { throw Error('Insufficient storage quota'); }), /quota/);
  await assert.rejects(run([{}], async () => ({})), /no download URL/);
});
