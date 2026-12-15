from pathlib import Path
import base64
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1] / "extension"
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 page=b.new_page(viewport={'width':640,'height':400},device_scale_factor=2)
 page.evaluate('''window.saved={dislikes:true};window.writes=[];window.chrome={storage:{local:{get:async d=>({...d,...saved}),set:async v=>{writes.push(v);Object.assign(saved,v)}}}}''')
 html=(ROOT/'popup.html').read_text(encoding="utf-8").replace('<script src="popup.js"></script>','').replace('<link rel="stylesheet" href="popup.css">','').replace('icons/48.png','data:image/png;base64,'+base64.b64encode((ROOT/'icons/48.png').read_bytes()).decode())
 def render():
  page.set_content(html);page.add_style_tag(path=ROOT/'popup.css');page.add_script_tag(content='(()=>{'+(ROOT/'popup.js').read_text(encoding="utf-8")+'})()')
 render();page.locator('#shorts').wait_for();page.wait_for_function('!document.getElementById("dislikes").disabled');assert page.locator('#shorts').is_checked();assert page.locator('#ads').is_checked();assert not page.locator('#dislikes').is_checked()
 assert page.locator('#shorts').evaluate('(e)=>getComputedStyle(e).borderRadius')=='50%'
 assert page.locator('#shorts').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(23, 23, 23)'
 assert page.locator('#dislikes').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
 assert page.locator('#shorts').evaluate('(e)=>e.getBoundingClientRect().width')==20
 page.locator('#shorts').focus();page.keyboard.press('Space');page.wait_for_function('saved.shorts===false && !document.getElementById("shorts").disabled');assert not page.locator('#shorts').is_checked()
 page.keyboard.press('Space');page.wait_for_function('saved.shorts===true && !document.getElementById("shorts").disabled');assert page.locator('#shorts').is_checked()
 page.evaluate('writes.length=0')
 page.locator('#dislikes').click();assert page.locator('#consent').is_visible();assert page.evaluate('writes.length')==0
 page.locator('#cancel').click();assert not page.locator('#dislikes').is_checked();assert page.evaluate('writes.length')==0
 page.locator('#dislikes').click();page.locator('#accept').click();assert page.locator('#dislikes').is_checked();assert page.evaluate('saved.dislikes && saved.dislikesConsent')
 page.locator('#dislikes').click();assert not page.locator('#dislikes').is_checked();assert page.evaluate('!saved.dislikes && !saved.dislikesConsent')
 page.locator('#shorts').click();assert not page.locator('#shorts').is_checked();assert page.locator('#ads').is_checked();page.locator('#shorts').click()
 assert page.locator('.donate').get_attribute('href')=='https://app.lava.top/2281929950';assert page.locator('.author-link').get_attribute('href')=='https://t.me/HeKrOmAnT';assert page.locator('.privacy').get_attribute('href')=='https://hekromant.github.io/noshorts/privacy.html#en'
 render();page.wait_for_function('!document.getElementById("dislikes").disabled');assert not page.locator('#dislikes').is_checked()
 print('Popup: consent required for previous implicit setting, cancellation, enabling, disabling, independent toggles, donation and privacy links passed')
 # Test language and theme, including translated consent and persistence.
 assert page.locator('html').get_attribute('lang')=='en';assert page.locator('html').get_attribute('data-theme')=='light'
 page.locator('#language').click();assert page.locator('html').get_attribute('lang')=='ru';assert page.get_by_text('Блокировать Shorts').is_visible()
 assert page.locator('.privacy').get_attribute('href') == 'https://hekromant.github.io/noshorts/privacy.html#ru'
 assert page.locator('#flag').get_attribute('src') == 'icons/flag-ru.svg'
 page.locator('#theme').click();assert page.locator('html').get_attribute('data-theme')=='dark';assert page.locator('#sun').is_visible() and not page.locator('#moon').is_visible();assert page.locator('#shorts').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(238, 238, 238)'
 page.locator('#dislikes').click();assert page.get_by_text('Включить',exact=True).is_visible();page.locator('#language').click();assert page.get_by_text('Enable',exact=True).is_visible();page.locator('#cancel').click()
 render();page.wait_for_function('!document.getElementById("theme").disabled');assert page.locator('html').get_attribute('data-theme')=='dark';assert page.locator('html').get_attribute('lang')=='en'
 assert page.locator('#shorts').is_checked() and page.locator('#ads').is_checked() and not page.locator('#dislikes').is_checked()
 print('Language, theme, translated consent, persistence, round checkboxes passed')
 b.close()
