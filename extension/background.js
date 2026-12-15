const cache = new Map(), pending = new Map();
async function getVotes(id){
  const old=cache.get(id);if(old&&old.until>Date.now())return old.data;
  if(pending.has(id))return pending.get(id);
  const job=(async()=>{try{const r=await fetch('https://returnyoutubedislikeapi.com/votes?videoId='+encodeURIComponent(id),{credentials:'omit',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();const v=await r.json();if(!Number.isFinite(v.dislikes)||v.dislikes<0)throw Error();const data={dislikes:v.dislikes};if(cache.size>=200)cache.delete(cache.keys().next().value);cache.set(id,{until:Date.now()+600000,data});return data;}catch(_){return null;}finally{pending.delete(id);}})();pending.set(id,job);return job;
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type!=='ns-votes'||!/^[-\w]{11}$/.test(message.id||'')||!/^https?:\/\/(?:www\.|m\.)?youtube\.com\//.test(sender.url||''))return false;
  chrome.storage.local.get({dislikes:false,dislikesConsent:false}).then(p=>p.dislikes===true&&p.dislikesConsent===true?getVotes(message.id):null).then(reply,()=>reply(null));return true;
});
// Serialize updates so rapid preference changes cannot leave stale rules enabled.
let ruleUpdate=Promise.resolve();
function updateRules(){
  ruleUpdate=ruleUpdate.catch(console.error).then(async()=>{
    const {ads,shorts}=await chrome.storage.local.get({ads:true,shorts:true});
    const pairs=[['ad_network',ads!==false],['shorts_navigation',shorts!==false]];
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds:pairs.filter(([,on])=>on).map(([id])=>id),
      disableRulesetIds:pairs.filter(([,on])=>!on).map(([id])=>id)
    });
  });
  return ruleUpdate;
}
chrome.runtime.onInstalled.addListener(()=>updateRules().catch(console.error));
chrome.runtime.onStartup.addListener(()=>updateRules().catch(console.error));
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.ads||changes.shorts))updateRules().catch(console.error);});
