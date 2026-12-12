import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL,
  PROJECT_SEO,
  STATIC_PAGE_SEO,
  resolveRoute,
  buildRouteSeoMeta,
} from '../src/utils/seo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const blogPostsPath = path.join(rootDir, 'src', 'data', 'blogPosts.json');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function injectMetaIntoHtml(templateHtml, meta) {
  let html = templateHtml;
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeUrl = escapeHtml(meta.canonicalUrl);
  const ogType = escapeHtml(meta.ogType || 'website');

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeUrl}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  const ldTag = `    <script id="nsh-jsonld" type="application/ld+json">${JSON.stringify(meta.jsonLd)}</script>\n  </head>`;
  html = html.replace(/<\/head>/i, ldTag);

  if (meta.canonicalUrl !== `${SITE_URL}/`) {
    html = html.replace(/(src|href)="\.\/(assets\/|favicon\.svg)/g, '$1="/$2');
  }
  return html;
}

const templatePath = path.join(distDir, 'index.html');
if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templatePath, 'utf-8');
const blogPosts = JSON.parse(fs.readFileSync(blogPostsPath, 'utf-8'));

const allEntries = [];

for (const routePath of Object.keys(STATIC_PAGE_SEO)) {
  const route = resolveRoute(routePath, '');
  const meta = buildRouteSeoMeta(route);
  allEntries.push({
    path: routePath,
    meta,
    priority: routePath === '/' ? '1.0' : '0.8',
    changefreq: routePath === '/' || routePath === '/blogs' ? 'weekly' : 'monthly',
  });
}

for (const id of Object.keys(PROJECT_SEO)) {
  const routePath = `/project/${id}`;
  const route = resolveRoute(routePath, '');
  const meta = buildRouteSeoMeta(route);
  allEntries.push({
    path: routePath,
    meta,
    priority: '0.9',
    changefreq: 'weekly',
  });
}

for (const post of blogPosts) {
  if (!post.slug) continue;
  const routePath = `/blog/${post.slug}`;
  const route = resolveRoute(routePath, '');
  const meta = buildRouteSeoMeta(route, post);
  allEntries.push({
    path: routePath,
    meta,
    priority: '0.7',
    changefreq: 'monthly',
  });
}

let htmlCount = 0;
for (const entry of allEntries) {
  const renderedHtml = injectMetaIntoHtml(templateHtml, entry.meta);
  if (entry.path === '/') {
    fs.writeFileSync(templatePath, renderedHtml, 'utf-8');
  } else {
    const outDir = path.join(distDir, entry.path.replace(/^\//, ''));
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), renderedHtml, 'utf-8');
  }
  htmlCount++;
}

const today = new Date().toISOString().split('T')[0];
const urlNodes = allEntries
  .map(
    (e) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${e.path === '/' ? '/' : e.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
  )
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
console.log(`SEO prerender complete: ${htmlCount} HTML routes + sitemap.xml generated.`);
