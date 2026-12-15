(() => {
  'use strict';
  if (globalThis.__noShortsLoaded) return;
  globalThis.__noShortsLoaded = true;
  const hosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
  const cards = [
    'ytd-rich-item-renderer','ytd-video-renderer','ytd-grid-video-renderer',
    'ytd-compact-video-renderer','ytd-playlist-video-renderer','ytd-notification-renderer',
    'yt-lockup-view-model','ytm-rich-item-renderer','ytm-video-with-context-renderer',
    'ytm-compact-video-renderer','ytm-video-renderer','ytm-grid-video-renderer',
    'ytm-playlist-video-renderer','ytm-notification-renderer','ytm-media-item',
    'ytd-reel-item-renderer','ytm-reel-item-renderer'
  ].join(',');
  const nav = [
    'ytd-guide-entry-renderer','ytd-mini-guide-entry-renderer','ytm-pivot-bar-item-renderer',
    'yt-tab-shape','tp-yt-paper-tab','[role="tab"]','yt-chip-cloud-chip-renderer',
    'ytm-chip-cloud-chip-renderer','ytm-pivot-bar-item','ytm-tab-renderer'
  ].join(',');
  const shelves = ['ytd-rich-section-renderer','ytm-rich-section-renderer',
    'ytd-shelf-renderer','ytm-shelf-renderer','ytd-rich-shelf-renderer',
    'ytm-rich-shelf-renderer','yt-horizontal-list-renderer','ytm-horizontal-card-list-renderer'].join(',');
  const markers = '[overlay-style="SHORTS" i],[data-style="SHORTS" i],ytm-shorts-lockup-view-model,yt-shorts-lockup-view-model';
  const linkSelector = 'a[href*="shorts" i]';
  const labels = new Set(['shorts','youtube shorts','шортс','шортсы','короткие видео','короткие ролики','short videos']);
  function exactLabel(s) { return labels.has((s || '').trim().toLowerCase().replace(/\s+/g, ' ')); }
  function classify(value) {
    try {
      const u = new URL(value, document.baseURI || location.href);
      if (!hosts.has(u.hostname) || !['http:','https:'].includes(u.protocol)) return null;
      if (/^\/(?:shorts|feed\/shorts)(?:\/|$)/i.test(u.pathname)) return { kind:'shorts', target:'/' };
      const channel = u.pathname.match(/^(\/(?:@[^/]+|(?:channel|c|user)\/[^/]+))\/shorts(?:\/|$)/i);
      if (channel) return {kind:'channel', target:channel[1]+'/videos'};
    } catch (_) { /* malformed or unsupported URL */ }
    return null;
  }
  let enabled = false, preferenceChanged = false;
  function guard() {
    if (!enabled) return false;
    const blocked = classify(location.href);
    if (!blocked) {
      document.documentElement?.removeAttribute('data-ns-blocked');
      return false;
    }
    document.documentElement?.setAttribute('data-ns-blocked','1');
    document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (_) {} });
    const destination = new URL(blocked.target, location.origin).href;
    if (destination !== location.href) location.replace(destination);
    return true;
  }
  function scan() {
    if (!enabled || guard() || !document.documentElement) return;
    document.documentElement.setAttribute('data-ns-shorts','');
    const hidden = new Set();
    for (const link of document.querySelectorAll(linkSelector)) {
      if (!classify(link.getAttribute('href'))) continue;
      hidden.add(link.closest(nav) || link.closest(cards) || link);
    }
    for (const marker of document.querySelectorAll(markers)) {
      const card = marker.closest(cards);
      if (card) hidden.add(card);
    }
    for (const item of document.querySelectorAll(nav)) {
      const label = item.querySelector('yt-formatted-string,yt-core-attributed-string,.ytChipShapeChip,[role="text"],.pivot-bar-item-title');
      if (exactLabel(item.getAttribute('aria-label')) || exactLabel(item.textContent) || exactLabel(label?.textContent)) hidden.add(item);
    }
    // Only hide a generic shelf if its own heading names Shorts AND every
    // identifiable video card belongs to the short-video format.
    for (const shelf of document.querySelectorAll(shelves)) {
      const heading = shelf.querySelector(':scope > #title,:scope > #header #title,:scope > #header h2,:scope > #header h3,:scope > h2,:scope > h3,:scope > .shelf-header h2,:scope > .shelf-header h3');
      const items = [...shelf.querySelectorAll(cards+',ytm-shorts-lockup-view-model,yt-shorts-lockup-view-model')];
      if (exactLabel(heading?.textContent) && items.length && items.every(c => hidden.has(c) || c.matches(markers) || c.closest('ytd-reel-shelf-renderer,ytm-reel-shelf-renderer') || c.querySelector(markers))) hidden.add(shelf);
    }
    // YouTube recycles nodes during SPA navigation. Restore cards no longer matching.
    for (const el of document.querySelectorAll('[data-ns-hidden="1"]')) if (!hidden.has(el)) el.removeAttribute('data-ns-hidden');
    for (const el of hidden) if (el.getAttribute('data-ns-hidden') !== '1') el.setAttribute('data-ns-hidden','1');
  }
  let queued = false;
  function schedule() {
    if (!enabled || queued) return;
    queued = true;
    setTimeout(() => { queued = false; scan(); }, 50);
  }
  function onLink(event) {
    if (!enabled) return;
    const link = event.target?.closest?.('a[href]');
    if (!link || !classify(link.getAttribute('href'))) return;
    event.preventDefault(); event.stopImmediatePropagation();
  }
  window.addEventListener('click', onLink, true);
  window.addEventListener('auxclick', onLink, true);
  window.addEventListener('popstate', () => { guard(); schedule(); });
  for (const type of ['yt-navigate-start','yt-navigate-finish','yt-page-data-updated']) document.addEventListener(type, () => { guard(); schedule(); }, true);
  new MutationObserver(schedule).observe(document, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','aria-label','overlay-style','data-style','is-shorts']});
  let lastUrl = location.href;
  setInterval(() => { if (location.href !== lastUrl) { lastUrl = location.href; guard(); schedule(); } }, 150);
  function applyPreference(value) {
    enabled = value !== false;
    document.documentElement?.toggleAttribute('data-ns-shorts', enabled);
    if (!enabled) {
      document.documentElement?.removeAttribute('data-ns-blocked');
      for (const el of document.querySelectorAll('[data-ns-hidden]')) el.removeAttribute('data-ns-hidden');
      return;
    }
    guard(); schedule();
  }
  // At document_start the root may not exist yet.
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement?.toggleAttribute('data-ns-shorts', enabled);
    schedule();
  }, {once:true});
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area==='local' && changes.shorts) {
      preferenceChanged=true; applyPreference(changes.shorts.newValue);
    }
  });
  chrome.storage.local.get({shorts:true}).then(p=>{
    if(!preferenceChanged) applyPreference(p.shorts);
  }).catch(()=>{if(!preferenceChanged) applyPreference(false);});
})();
