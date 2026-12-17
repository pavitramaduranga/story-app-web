const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

test('the SEO check looks for fragments on the page selected by the HTML base', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baboo-links-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const site = 'https://baboostories.com';
  const page = url => `<title>Story</title><meta name="description" content="${'a'.repeat(90)}">
    <link rel="canonical" href="${site}${url}"><h1>Story</h1>`;
  fs.mkdirSync(path.join(root, 'guide'));
  fs.writeFileSync(path.join(root, 'sitemap.xml'),
    `<urlset><url><loc>${site}/</loc></url><url><loc>${site}/guide/</loc></url></urlset>`);
  fs.writeFileSync(path.join(root, 'index.html'), page('/'));
  const check = href => {
    fs.writeFileSync(path.join(root, 'guide/index.html'),
      `<base href="/">${page('/guide/')}<a href="${href}">Read</a><h2 id="story">Story</h2>`);
    return spawnSync(process.execPath, [path.resolve(__dirname, '../scripts/validate-seo.mjs')],
      { cwd: root, encoding: 'utf8' });
  };
  const broken = check('#story');
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /missing fragment #story resolves to \/#story/);
  const fixed = check('/guide/?from=library#story');
  assert.equal(fixed.status, 0, fixed.stderr);
});
