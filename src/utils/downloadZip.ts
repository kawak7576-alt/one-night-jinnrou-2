import { collectAllCustomImages } from '../assets/roleImages';

export function hasAnyCustomImages(): boolean {
  const custom = collectAllCustomImages();
  return (
    !!custom.avatar ||
    Object.keys(custom.roles).length > 0 ||
    !!custom.ogp
  );
}

/**
 * Bakes current client-side custom images (roles, avatar, ogp) to server source files
 */
export async function bakeCustomImagesToServer(): Promise<boolean> {
  try {
    const custom = collectAllCustomImages();
    const hasAnyCustom =
      !!custom.avatar ||
      Object.keys(custom.roles).length > 0 ||
      !!custom.ogp;

    if (!hasAnyCustom) return true;

    const res = await fetch('/api/bake-custom-images', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(custom),
    });
    return res.ok;
  } catch (err) {
    console.error('Failed to bake custom images to server:', err);
    return false;
  }
}

function openDownloadPageInNewTab(): void {
  const a = document.createElement('a');
  a.href = `/download?auto=1&t=${Date.now()}`;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (a.parentNode) document.body.removeChild(a);
  }, 500);
}

/**
 * Triggers a fresh browser download of the latest project source code ZIP,
 * ensuring all currently set custom images are baked as default files!
 */
export async function downloadProjectZip(onProgress?: (status: boolean) => void): Promise<boolean> {
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  const needsBake = hasAnyCustomImages();

  // In sandboxed preview iframes, <a download> and blob: downloads are often blocked.
  // When no custom images need baking, open /download?auto=1 synchronously inside the click gesture.
  if (inIframe && !needsBake) {
    openDownloadPageInNewTab();
    return true;
  }

  if (onProgress) onProgress(true);
  try {
    // 1. First bake any custom images currently stored in localStorage to server
    if (needsBake) {
      await bakeCustomImagesToServer();
    }

    if (inIframe) {
      openDownloadPageInNewTab();
      return true;
    }

    // 2. Verify ZIP endpoint is reachable, then let the browser stream it natively
    const url = `/project.zip?t=${Date.now()}`;
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }

    window.location.assign(url);
    return true;
  } catch (err) {
    console.error('Direct download failed, opening dedicated download page:', err);
    try {
      openDownloadPageInNewTab();
      return true;
    } catch {
      return false;
    }
  } finally {
    if (onProgress) onProgress(false);
  }
}
