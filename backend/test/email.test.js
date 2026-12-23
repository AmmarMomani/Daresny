const { test } = require('node:test');
const assert = require('node:assert/strict');
const { renderHtml } = require('../src/services/emailService');

test('emails escape text written by users', () => {
  const html = renderHtml({ heading: '<img src=x>', intro: 'Hi', rows: [['Lesson', '<script>']] });
  assert.ok(!html.includes('<img') && !html.includes('<script>'));
});
