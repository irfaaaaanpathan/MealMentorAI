import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = fs.existsSync(path.join(__dirname, 'dist'))
  ? path.join(__dirname, 'dist')
  : path.join(__dirname, 'dist-web');
const rootDir = path.join(__dirname, '..');
const localReleaseApkPath = path.join(
  __dirname,
  'android',
  'app',
  'build',
  'outputs',
  'apk',
  'release',
  'app-release.apk'
);
const fallbackRootApkPath = path.join(rootDir, 'mealmentor-ai.apk');

function getApkPath() {
  return fs.existsSync(localReleaseApkPath) ? localReleaseApkPath : fallbackRootApkPath;
}
const PORT = 3000;

function getApkSizeMb() {
  try {
    const stats = fs.statSync(getApkPath());
    return (stats.size / (1024 * 1024)).toFixed(1);
  } catch {
    return '0.0';
  }
}

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.apk': 'application/vnd.android.package-archive',
};

function renderDownloadHtml(host) {
  const localApkUrl = `http://${host}/download-apk`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(localApkUrl)}&bgcolor=FFFFFF&color=005C55`;
  const apkSizeMb = getApkSizeMb();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Download MealMentor AI - Official Native Android APK (v1.1.4)</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { background: #0E1D13; color: #F0FDF4; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; }
    .card { background: #162B1D; border: 1px solid rgba(74, 222, 128, 0.2); border-radius: 24px; max-width: 480px; width: 100%; padding: 32px 24px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
    .badge { display: inline-block; background: rgba(34, 197, 94, 0.15); color: #4ADE80; font-size: 12px; font-weight: 700; text-transform: uppercase; padding: 6px 14px; border-radius: 20px; margin-bottom: 16px; border: 1px solid rgba(74, 222, 128, 0.3); }
    h1 { font-size: 28px; font-weight: 800; color: #FFFFFF; margin-bottom: 8px; letter-spacing: -0.5px; }
    p.sub { font-size: 15px; color: #94A3B8; margin-bottom: 24px; line-height: 1.5; }
    .btn-primary { display: flex; align-items: center; justify-content: center; gap: 10px; background: linear-gradient(135deg, #005C55 0%, #003833 100%); color: #FFFFFF; text-decoration: none; font-size: 17px; font-weight: 700; padding: 16px 24px; border-radius: 16px; margin-bottom: 12px; box-shadow: 0 8px 24px rgba(0, 92, 85, 0.4); transition: transform 0.2s; border: 1px solid #4ADE80; }
    .btn-primary:active { transform: scale(0.98); }
    .btn-secondary { display: flex; align-items: center; justify-content: center; gap: 8px; background: rgba(255, 255, 255, 0.08); color: #86EFAC; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 20px; border-radius: 14px; margin-bottom: 18px; border: 1px solid rgba(134, 239, 172, 0.25); }
    .btn-secondary:hover { background: rgba(255, 255, 255, 0.14); }
    .qr-box { background: #FFFFFF; padding: 14px; border-radius: 18px; display: inline-block; margin-bottom: 20px; box-shadow: 0 4px 16px rgba(0,0,0,0.3); }
    .qr-box img { display: block; border-radius: 8px; }
    .features { text-align: left; background: #0E1D13; border-radius: 16px; padding: 16px; margin-bottom: 20px; border: 1px solid #1E3A26; }
    .features h3 { font-size: 13px; color: #86EFAC; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; }
    .features ul { list-style: none; }
    .features li { font-size: 13px; color: #CBD5E1; margin-bottom: 8px; display: flex; align-items: flex-start; gap: 8px; }
    .features li::before { content: "✓"; color: #4ADE80; font-weight: bold; }
    .info-footer { font-size: 12px; color: #64748B; line-height: 1.4; }
    .web-link { margin-top: 18px; display: block; color: #4ADE80; font-size: 13px; text-decoration: none; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">🔥 Latest Local Native Release • v1.1.4</div>
    <h1>MealMentor AI</h1>
    <p class="sub">Full Native Android App (React Native + Hermes)</p>
    
    <a href="/download-apk" class="btn-primary" download>
      <span>⬇️ Download Latest Android APK (${apkSizeMb} MB)</span>
    </a>

    <div class="qr-box">
      <img src="${qrUrl}" alt="Scan QR to Download APK" width="180" height="180" />
    </div>
    <div style="font-size: 12px; color: #94A3B8; margin-bottom: 18px;">
      📱 Scan with your phone camera to download directly to Android
    </div>

    <div class="features">
      <h3>✨ What's In This Official Native Release:</h3>
      <ul>
        <li><strong>Pure React Native:</strong> Complete native Android app with Hermes runtime (no WebView wrapper).</li>
        <li><strong>Upfront Permissions:</strong> Prompts camera and gallery access smoothly on first launch.</li>
        <li><strong>Full-Screen Camera Guide:</strong> 3-step clinical photo guide cards for first-time users.</li>
        <li><strong>Direct Hardware Camera:</strong> In-app viewfinder + direct phone camera toggle.</li>
        <li><strong>Firebase Authentication:</strong> Secure email/password login, registration, and OTP verification for Android.</li>
        <li><strong>7 Modular Health Trackers:</strong> Hydration, Sleep, Supplements, Food, Steps, Workout, and Weight.</li>
      </ul>
    </div>

    <div class="info-footer">
      Latest Local Release Build • ${apkSizeMb} MB • Compatible with Android 8.0 through Android 15+.
    </div>

    <a href="/" class="web-link">← Open Web App Preview</a>
  </div>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
  let reqPath = reqUrl.pathname;
  const host = req.headers.host || `localhost:${PORT}`;

  // 1. Download landing page
  if (reqPath === '/download' || reqPath === '/get-app') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(renderDownloadHtml(host));
    return;
  }

  // 2. Direct APK Download Binary Streams
  if (reqPath === '/download-apk' || reqPath === '/mealmentor-ai.apk' || reqPath === '/app.apk') {
    const currentApkPath = getApkPath();
    fs.stat(currentApkPath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('APK not found on server.');
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="mealmentor-ai-v1.1.4-latest.apk"',
        'Content-Length': stats.size,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const readStream = fs.createReadStream(currentApkPath);
      readStream.pipe(res);
    });
    return;
  }

  // 3. Static Web Bundle
  if (reqPath === '/') reqPath = '/index.html';

  let filePath = path.join(distDir, reqPath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA routing
      filePath = path.join(distDir, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500);
        res.end('Server Error');
        return;
      }

      // Inject floating download banner into HTML for immediate visibility
      if (ext === '.html') {
        let htmlStr = content.toString('utf8');
        const bannerHtml = `
<div id="latest-apk-banner" style="position:fixed;top:0;left:0;right:0;z-index:999999;background:#14532D;color:#FFFFFF;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 12px rgba(0,0,0,0.3);font-family:sans-serif;font-size:13px;">
  <div style="display:flex;align-items:center;gap:8px;">
    <span style="background:#22C55E;color:#052E16;padding:2px 8px;border-radius:10px;font-weight:bold;font-size:11px;">NEW</span>
    <span><strong>MealMentor AI Android App (v1.0.3)</strong> is available!</span>
  </div>
  <div style="display:flex;align-items:center;gap:8px;">
    <a href="/download-apk" style="background:#22C55E;color:#052E16;text-decoration:none;font-weight:bold;padding:6px 14px;border-radius:8px;font-size:12px;">⬇️ Download APK</a>
    <a href="/download" style="color:#86EFAC;text-decoration:underline;font-size:12px;">View Details / QR</a>
  </div>
</div>
<style>
  body { padding-top: 46px !important; }
</style>
`;
        if (htmlStr.includes('<body>')) {
          htmlStr = htmlStr.replace('<body>', `<body>${bannerHtml}`);
        } else {
          htmlStr = bannerHtml + htmlStr;
        }
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(htmlStr);
        return;
      }

      res.writeHead(200, {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
      });
      res.end(content);
    });
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use.`);
  } else {
    console.error('Server error:', err);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`MealMentor AI running at http://localhost:${PORT}`);
  console.log(`Download Hub: http://localhost:${PORT}/download`);
  console.log(`Direct APK: http://localhost:${PORT}/download-apk`);
  for (const ip of getLanIps()) {
    console.log(`LAN QR / Phone Download: http://${ip}:${PORT}/download`);
  }
});

