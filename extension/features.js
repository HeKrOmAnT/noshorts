(() => {
  'use strict';
  if (globalThis.__nsFeaturesLoaded) return;
  globalThis.__nsFeaturesLoaded = true;
  const defaults = {ads:true,dislikes:false,dislikesConsent:false,language:"en"};
  let prefs = {...defaults}, settingsReady = false;
  let lastId = null, votes = null, requested = null, retryAt = 0, requestSeq = 0;
  let adVideo, adMuted, adSeekAt = 0, dislikeButton, count, pipButton;
  const root = () => document.documentElement;
  const id = () => { const value = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null; return /^[\w-]{11}$/.test(value || '') ? value : null; };
  const player = () => document.querySelector('#movie_player, #player-container-id .html5-video-player, .html5-video-player');
  const video = () => player()?.querySelector('video.html5-main-video,video');
  const russian = () => prefs.language === 'ru';
  const tr = (ru,en) => russian()?ru:en;
  function settings(p) {
    const wasEnabled = prefs.dislikes;
    settingsReady = true; prefs = {ads:p?.ads!==false,dislikes:p?.dislikes===true&&p?.dislikesConsent===true,dislikesConsent:p?.dislikesConsent===true,language:p?.language==='ru'?'ru':'en'};
    if(wasEnabled && !prefs.dislikes){requestSeq++;requested=null;votes=null;}
    tick();setPipLabel();
  }
  function restoreAd() { if(adVideo){adVideo.muted=adMuted;adVideo=null;} adSeekAt=0; }
  function ads() {
    const p=player(), v=video();
    const playingAd = settingsReady && prefs.ads && p?.matches('.ad-showing,.ad-interrupting');
    if(!playingAd || !v) {restoreAd();return;}
    if(adVideo!==v){restoreAd();adVideo=v;adMuted=v.muted;}
    if(!v.muted)v.muted=true;
    const skip=p.querySelector('.ytp-skip-ad-button,.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-ad-skip-button-container button');
    if(skip && !skip.disabled && skip.getClientRects().length){skip.click();return;}
    // Only move playback while the player explicitly identifies an ad. Never infer from duration.
    if(Number.isFinite(v.duration)&&v.duration>0&&v.currentTime<v.duration-.2&&Date.now()-adSeekAt>1500){try{v.currentTime=Math.max(0,v.duration-.1);adSeekAt=Date.now();}catch(_){}}
  }
  async function requestVotes(videoId) {
    requested=videoId; votes=null; const seq=++requestSeq;
    const timeout=setTimeout(()=>receiveVotes(videoId,seq,null),25000);
    try { receiveVotes(videoId,seq,await chrome.runtime.sendMessage({type:'ns-votes',id:videoId})); }
    catch (_) { receiveVotes(videoId,seq,null); }
    finally { clearTimeout(timeout); }
  }
  function receiveVotes(videoId,seq,result){
    if(seq!==requestSeq||id()!==videoId||!prefs.dislikes)return;
    votes=Number.isFinite(result?.dislikes)&&result.dislikes>=0?Math.round(result.dislikes):false;
    retryAt=Date.now()+60000;updateVotes();
  }
  const dislikeSelector = [
    'dislike-button-view-model button', '#segmented-dislike-button button',
    'ytd-segmented-like-dislike-button-renderer button.yt-spec-button-shape-next--segmented-end',
    'segmented-like-dislike-button-view-model button.yt-spec-button-shape-next--segmented-end',
    'ytd-video-primary-info-renderer #top-level-buttons-computed > ytd-toggle-button-renderer:nth-child(2) button',
    'ytd-video-primary-info-renderer #top-level-buttons-computed > ytd-toggle-button-renderer:nth-child(2) tp-yt-paper-icon-button'
  ].join(',');
  function findDislike(){
    const scopes=document.querySelectorAll('ytd-watch-metadata, ytd-video-primary-info-renderer, ytm-slim-video-action-bar-renderer');
    for(const scope of scopes){
      const found=[...scope.querySelectorAll(dislikeSelector)].find(b=>b.getClientRects().length && !b.closest('[hidden]'));
      if(found)return found;
    }
    return null;
  }
  function clearVotes(){
    count?.remove();dislikeButton?.removeAttribute('data-ns-dislike');count=null;dislikeButton=null;
  }
  function updateVotes(){
    if(!settingsReady||!prefs.dislikes||!id()||typeof votes!=='number'){clearVotes();return;}
    const b=findDislike();
    if(!b){clearVotes();return;}
    if(b!==dislikeButton||!count?.isConnected||count.parentElement!==b){
      clearVotes();dislikeButton=b;
      count=document.createElement('span');count.className='ns-dislike-count';
      b.append(count);b.setAttribute('data-ns-dislike','');
    }
    const locale=russian()?'ru-RU':'en';
    const formatted=new Intl.NumberFormat(locale,{notation:'compact',maximumFractionDigits:1}).format(votes);
    if(count.textContent!==formatted)count.textContent=formatted;
    count.title=tr('Примерное число дизлайков: ','Estimated dislikes: ')+new Intl.NumberFormat(locale).format(votes)+' · Return YouTube Dislike';
  }
  function setPipLabel(error=false){
    if(!pipButton)return;
    const active=!!document.pictureInPictureElement;
    const label=active?tr('Закрыть плавающее окно','Exit picture-in-picture'):tr('Картинка в картинке','Picture-in-picture');
    pipButton.title=error?tr('Плавающее окно недоступно для этого видео или браузера','Picture-in-picture is unavailable for this video or browser'):label;
    pipButton.setAttribute('aria-label',label);pipButton.setAttribute('aria-pressed',String(active));
  }
  async function openPip(e){
    e.preventDefault();e.stopPropagation();
    const v=video();
    try{
      if(document.pictureInPictureElement){await document.exitPictureInPicture();setPipLabel();return;}
      if(!v||!v.readyState||!v.requestPictureInPicture)throw Error('PiP unavailable');
      v.disablePictureInPicture=false;v.removeAttribute('disablepictureinpicture');
      await v.requestPictureInPicture();setPipLabel();
    }catch(_){setPipLabel(true);}
  }
  function makePip(){
    const b=document.createElement('button');b.type='button';b.id='ns-pip-button';b.className='ytp-button ns-pip-button';
    const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','30');svg.setAttribute('height','30');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    const path=document.createElementNS(ns,'path');path.setAttribute('fill','currentColor');
    path.setAttribute('d','M19 7H5v10h14V7zm0-2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14zm-1 7h-6v4h6v-4z');svg.append(path);b.append(svg);b.addEventListener('click',openPip);return b;
  }
  function directChild(parent,node){while(node&&node.parentElement!==parent)node=node.parentElement;return node;}
  function mountPip(){
    const p=player(), v=video(), controls=p?.querySelector('.ytp-right-controls');
    const gear=controls?.querySelector('.ytp-settings-button');
    if(!id()||!v||!controls||!gear){pipButton?.remove();return;}
    const g=directChild(controls,gear);
    if(!g){pipButton?.remove();return;}
    if(!pipButton){pipButton=makePip();setPipLabel();}
    const anchor=g.nextElementSibling;
    if(anchor!==pipButton&&(pipButton.parentElement!==controls||pipButton.nextElementSibling!==anchor))controls.insertBefore(pipButton,anchor||null);
    pipButton.disabled=typeof v.requestPictureInPicture!=='function';
  }
  function tick(){
    if(!root())return;
    const current=id();
    if(current!==lastId){lastId=current;requested=null;votes=null;requestSeq++;clearVotes();restoreAd();}
    root().toggleAttribute('data-ns-ads',settingsReady&&prefs.ads);
    if(settingsReady&&current&&prefs.dislikes&&(requested!==current||(votes===false&&Date.now()>retryAt)))requestVotes(current);
    ads();mountPip();updateVotes();
  }
  chrome.storage.local.get(defaults).then(settings).catch(()=>settings({ads:true,dislikes:false}));
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local')settings({...prefs,...Object.fromEntries(Object.entries(changes).map(([k,v])=>[k,v.newValue]))});});
  document.addEventListener('yt-navigate-start',()=>{requestSeq++;requested=null;votes=null;clearVotes();});
  document.addEventListener('yt-navigate-finish',tick);
  for(const name of ['enterpictureinpicture','leavepictureinpicture'])document.addEventListener(name,()=>setPipLabel(),true);
  setInterval(tick,500);tick();
})();
