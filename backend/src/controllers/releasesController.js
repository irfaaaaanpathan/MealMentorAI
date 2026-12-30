import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GITHUB_REPO = process.env.GITHUB_REPO || 'irfaaaaanpathan/MealMentorAI';
const CACHE_TTL_MS = 60 * 1000;

let cachedPayload = null;
let cachedAt = 0;

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num <= 0) return '—';
  const mb = num / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(num / 1024)} KB`;
}

function mapAsset(asset, platform) {
  if (!asset) return null;
  return {
    platform,
    name: asset.name,
    sizeBytes: asset.size,
    sizeFormatted: formatBytes(asset.size),
    downloadCount: asset.download_count || 0,
    updatedAt: asset.updated_at,
    downloadUrl: asset.browser_download_url,
    contentType: asset.content_type,
  };
}

function parseRelease(rel) {
  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const apkAsset =
    assets.find((a) => a.name.toLowerCase().endsWith('.apk')) || null;
  const ipaAsset =
    assets.find((a) => a.name.toLowerCase().endsWith('.ipa')) || null;

  return {
    id: rel.id,
    tag: rel.tag_name,
    name: rel.name || rel.tag_name,
    prerelease: Boolean(rel.prerelease),
    publishedAt: rel.published_at || rel.created_at,
    notes: rel.body || '',
    htmlUrl: rel.html_url,
    android: mapAsset(apkAsset, 'android'),
    ios: mapAsset(ipaAsset, 'ios'),
  };
}

async function fetchGithubReleases(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && now - cachedAt < CACHE_TTL_MS) {
    return cachedPayload;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'MealMentor-Azure-Portal',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const resp = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=15`,
    { headers }
  );

  if (!resp.ok) {
    throw new Error(`GitHub API responded with ${resp.status}`);
  }

  const rawList = await resp.json();
  const releases = (Array.isArray(rawList) ? rawList : [])
    .filter((r) => !r.draft)
    .map(parseRelease);

  // Pick newest release that has Android APK and newest release that has iOS IPA
  let latestAndroid = null;
  let latestIos = null;
  for (const rel of releases) {
    if (!latestAndroid && rel.android) {
      latestAndroid = { ...rel.android, tag: rel.tag, releaseName: rel.name, releaseUrl: rel.htmlUrl, publishedAt: rel.publishedAt };
    }
    if (!latestIos && rel.ios) {
      latestIos = { ...rel.ios, tag: rel.tag, releaseName: rel.name, releaseUrl: rel.htmlUrl, publishedAt: rel.publishedAt };
    }
    if (latestAndroid && latestIos) break;
  }

  const payload = {
    repo: GITHUB_REPO,
    repoUrl: `https://github.com/${GITHUB_REPO}`,
    actionsUrl: `https://github.com/${GITHUB_REPO}/actions`,
    fetchedAt: new Date().toISOString(),
    latest: {
      android: latestAndroid,
      ios: latestIos,
    },
    releases,
  };

  cachedPayload = payload;
  cachedAt = now;
  return payload;
}

export function serveDownloadsPortal(req, res) {
  const viewPath = path.join(__dirname, '..', 'views', 'downloadsPortal.html');
  res.sendFile(viewPath);
}

export function servePublicDownload(req, res) {
  const viewPath = path.join(__dirname, '..', 'views', 'publicDownload.html');
  res.sendFile(viewPath);
}

export async function getReleasesFeed(req, res) {
  try {
    const force = req.query.refresh === '1' || req.query.refresh === 'true';
    const data = await fetchGithubReleases(force);
    res.json({ success: true, ...data });
  } catch (error) {
    console.error('Releases feed error:', error.message);
    if (cachedPayload) {
      return res.json({
        success: true,
        stale: true,
        warning: error.message,
        ...cachedPayload,
      });
    }
    res.status(502).json({
      success: false,
      error: `Could not fetch releases from GitHub (${error.message}).`,
      repo: GITHUB_REPO,
      repoUrl: `https://github.com/${GITHUB_REPO}`,
      actionsUrl: `https://github.com/${GITHUB_REPO}/actions`,
      latest: { android: null, ios: null },
      releases: [],
    });
  }
}
