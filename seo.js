// Writes the absolute SEO addresses from baseUrl in assets/config.js. Run after changing the domain:  node seo.js
const fs = require('fs'), path = require('path');
const file = f => path.join(__dirname, f);
const read = f => fs.readFileSync(file(f), 'utf8');
const found = read('assets/config.js').match(/baseUrl\s*:\s*['"]([^'"]+)['"]/);
if (!found) throw new Error('baseUrl not found in assets/config.js');
const base = found[1].replace(/\/+$/, '');
const image = base + '/assets/imgs/tree.png';

for (const page of ['index.html', 'sofre.html', 'my-sofre.html']) {
  // remove the old image / url tags first, so running twice never duplicates them
  let html = read(page).replace(/[ \t]*<meta (property="og:(image|url)[^"]*"|name="twitter:image")[^>]*>\r?\n/g, '');
  const tags = [
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="768">',
    '<meta property="og:image:height" content="580">',
    `<meta name="twitter:image" content="${image}">`
  ];
  if (page === 'index.html') {
    tags.push(`<meta property="og:url" content="${base}/">`);
    html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${base}/$2`);
  }
  html = html.replace(/([ \t]*)<meta name="twitter:card"[^>]*>(\r?\n)/, (m, pad, nl) =>
    `${pad}<meta name="twitter:card" content="summary_large_image">${nl}` + tags.map(t => pad + t + nl).join(''));
  fs.writeFileSync(file(page), html);
}

// only the home page is indexable (the sofre pages are noindex)
fs.writeFileSync(file('sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${base}/</loc></url>\n</urlset>\n`);
fs.writeFileSync(file('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
console.log('SEO addresses set to ' + base);
