// proxy.js
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 3128;

// Whitelist of domains allowed to be scraped
const WHITELIST = ['httpbin.org', 'example.com'];

app.use('/', (req, res, next) => {
  const target = req.query.url;
  if (!target) return res.status(400).send('Missing URL param');

  try {
    const hostname = new URL(target).hostname;
    if (!WHITELIST.includes(hostname)) {
      return res.status(403).send('Domain not allowed');
    }

    createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: () => '',
    })(req, res, next);
  } catch (e) {
    res.status(400).send('Invalid URL');
  }
});

app.listen(PORT, () => {
  console.log(`✅ Proxy server running at http://localhost:${PORT}`);
});
