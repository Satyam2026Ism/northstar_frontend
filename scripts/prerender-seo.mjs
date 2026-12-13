import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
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

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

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

function injectMetaIntoHtml(templateHtml, meta, renderedRootHtml = null) {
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

  if (renderedRootHtml) {
    html = html.replace(
      /<div id="root"><\/div>/i,
      `<div id="root">${renderedRootHtml}</div>`
    );
  }

  if (meta.canonicalUrl !== `${SITE_URL}/`) {
    html = html.replace(/(src|href)="\.\/(assets\/|favicon\.svg)/g, '$1="/$2');
  }
  return html;
}

function startStaticServer(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      let filePath = path.join(root, reqPath === '/' ? 'index.html' : reqPath);

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        filePath = path.join(root, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function launchBrowser() {
  const candidates = [
    () => chromium.launch({ headless: true }),
    () => chromium.launch({ headless: true, channel: 'chrome' }),
    () => chromium.launch({ headless: true, channel: 'msedge' }),
  ];
  for (const attempt of candidates) {
    try {
      return await attempt();
    } catch {
      // try next browser binary
    }
  }
  return null;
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

// Phase 1: Write head-prerendered HTML + sitemap.xml first
for (const entry of allEntries) {
  const renderedHtml = injectMetaIntoHtml(templateHtml, entry.meta);
  if (entry.path === '/') {
    fs.writeFileSync(templatePath, renderedHtml, 'utf-8');
  } else {
    const outDir = path.join(distDir, entry.path.replace(/^\//, ''));
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), renderedHtml, 'utf-8');
  }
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

// Phase 2: Full-DOM prerendering via Playwright Chromium
let domCount = 0;
const browser = await launchBrowser();
if (!browser) {
  console.warn('Headless browser unavailable — completed <head> + JSON-LD prerender only.');
} else {
  const { server, baseUrl } = await startStaticServer(distDir);
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    // Block third-party scripts/fonts/media so static HTML stays clean and fast
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (!url.startsWith(baseUrl)) {
        return route.abort();
      }
      if (/\.(mp4|webm|pdf|woff2?)(\?|$)/i.test(url)) {
        return route.abort();
      }
      return route.continue();
    });

    const CONCURRENCY = 6;
    for (let i = 0; i < allEntries.length; i += CONCURRENCY) {
      const batch = allEntries.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(async (entry) => {
          const page = await context.newPage();
          try {
            await page.goto(`${baseUrl}${entry.path}`, {
              waitUntil: 'domcontentloaded',
              timeout: 20000,
            });
            await page.waitForFunction(
              () => {
                const root = document.getElementById('root');
                if (!root || root.children.length === 0) return false;
                const text = (root.textContent || '').trim();
                return text.length > 0 && text !== 'Loading...';
              },
              { timeout: 15000 }
            );
            // Allow lazy chunks & effects a brief settle window
            await page.waitForTimeout(200);
            const rootHtml = await page.evaluate(() => {
              const root = document.getElementById('root');
              return root ? root.innerHTML : '';
            });
            if (rootHtml) {
              const cleanRootHtml = rootHtml.split(baseUrl).join('');
              const fullHtml = injectMetaIntoHtml(templateHtml, entry.meta, cleanRootHtml);
              const outFile =
                entry.path === '/'
                  ? templatePath
                  : path.join(distDir, entry.path.replace(/^\//, ''), 'index.html');
              fs.writeFileSync(outFile, fullHtml, 'utf-8');
              domCount++;
            }
          } catch (err) {
            console.warn(`DOM prerender skipped for ${entry.path}: ${err.message}`);
          } finally {
            await page.close();
          }
        })
      );
    }
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
}

console.log(
  `SEO prerender complete: ${allEntries.length} routes (${domCount} full-DOM rendered) + sitemap.xml generated.`
);
