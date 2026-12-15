"""Offline DOM tests in Chromium. No extension installation or network required."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "extension"
HTML = '''<!doctype html><html><head><base href="https://www.youtube.com/"><title>Fixture</title></head><body>
<ytd-rich-item-renderer id="short"><a href="/shorts/abc">short</a></ytd-rich-item-renderer>
<ytd-rich-item-renderer id="normal"><a href="/watch?v=normal">Shorts tutorial, 20 seconds</a></ytd-rich-item-renderer>
<ytd-rich-section-renderer id="dedicated"><ytd-rich-shelf-renderer is-shorts><a href="/shorts/abc">short</a></ytd-rich-shelf-renderer></ytd-rich-section-renderer>
<ytd-guide-entry-renderer id="nav"><a href="/shorts">Shorts</a></ytd-guide-entry-renderer>
<yt-tab-shape id="tab"><a href="/@channel/shorts">Shorts</a></yt-tab-shape>
<yt-chip-cloud-chip-renderer id="chip">Shorts</yt-chip-cloud-chip-renderer>
<ytd-video-renderer id="badge"><a href="/watch?v=abc">title</a><span overlay-style="SHORTS"></span></ytd-video-renderer>
<ytd-shelf-renderer id="mixed"><h2>Shorts</h2><ytd-video-renderer id="mixedshort"><a href="/shorts/xyz">Short</a></ytd-video-renderer><ytd-video-renderer id="mixednormal"><a href="/watch?v=long">normal</a></ytd-video-renderer></ytd-shelf-renderer>
<ytm-reel-shelf-renderer id="mobileShelf">Shorts</ytm-reel-shelf-renderer>
<ytm-video-with-context-renderer id="mobile"><a href="https://m.youtube.com/shorts/abc">Short</a></ytm-video-with-context-renderer>
<ytm-video-with-context-renderer id="mobilenormal"><a href="/watch?v=long">Normal</a></ytm-video-with-context-renderer>
<yt-lockup-view-model id="modern"><ytm-shorts-lockup-view-model>Short</ytm-shorts-lockup-view-model></yt-lockup-view-model>
<a id="external" href="https://example.com/shorts/xyz">external</a><a id="direct" href="/shorts/direct">direct</a>
</body></html>'''

def verify(page, label):
    page.set_content(HTML)
    page.add_style_tag(path=ROOT/'filter.css')
    page.evaluate("window.chrome={storage:{local:{get:async()=>({shorts:true})},onChanged:{addListener(fn){window.toggleShorts=fn}}}}")
    page.evaluate((ROOT/'filter.js').read_text(encoding="utf-8"))
    for id in ['short','dedicated','nav','tab','chip','badge','mixedshort','mobileShelf','mobile','modern','direct']:
        page.locator('#'+id).wait_for(state='hidden', timeout=3000)
    print(label+': 11 Shorts elements hidden')
    for id in ['normal','mixed','mixednormal','mobilenormal','external']:
        assert page.locator('#'+id).is_visible(), id
    print(label+': 5 non-Shorts elements preserved')
    page.evaluate('''() => {document.body.insertAdjacentHTML('beforeend','<ytd-video-renderer id="dynamic"><a href="/shorts/new">New</a></ytd-video-renderer>')}''')
    page.locator('#dynamic').wait_for(state='hidden')
    page.evaluate('''() => document.querySelector('#dynamic a').setAttribute('href','/watch?v=regular')''')
    page.locator('#dynamic').wait_for(state='visible')
    print(label+': dynamic insertion and recycled card restoration passed')
    page.evaluate('''() => {const a=document.querySelector('#direct'); window.clickBlocked=!a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}''')
    assert page.evaluate('window.clickBlocked')
    print(label+': link click blocked')
    page.evaluate("toggleShorts({shorts:{newValue:false}},'local')")
    for id in ['short','dedicated','nav','tab','chip','badge','mixedshort','mobileShelf','mobile','modern','direct']:
        page.locator('#'+id).wait_for(state='visible',timeout=3000)
    page.evaluate("""() => {const a=document.querySelector('#direct');a.addEventListener('click',e=>{window.linkAllowed=!e.defaultPrevented;e.preventDefault()},{once:true});a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}""")
    assert page.evaluate('window.linkAllowed')
    page.evaluate("toggleShorts({shorts:{newValue:true}},'local')")
    page.locator('#short').wait_for(state='hidden')
    page.locator('#chip').wait_for(state='hidden')
    print(label+': disabling restores all 11 elements and link clicks; re-enabling hides again')

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    verify(browser.new_page(),'Extension CSS/JS (isolated fixture)')
    browser.close()
