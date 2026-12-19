from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':960})
    errors=[]
    page.on('pageerror',lambda e: (print(e),errors.append(e)))
    page.route('https://studio.test/', lambda r:r.fulfill(path=str(root/'dist/DeckMentor.html'),content_type='text/html; charset=utf-8'))
    page.goto('https://studio.test/',timeout=90000)
    page.set_default_timeout(30000)
    page.wait_for_function('a.buffer && b.buffer && b.peaks.length')
    page.screenshot(path='/tmp/preview.png')
    def do(i,expr):
        page.wait_for_function('step==='+str(i))
        page.evaluate(expr)
        page.wait_for_function('step==='+str(i+1))
    page.click("#example")
    page.wait_for_function("demo.length===2 && outputLevel()>.01")
    page.click("#example")
    page.check("#split")
    page.click("#pfl1")
    assert page.evaluate("b.pfl")
    page.uncheck("#split")
    assert not page.evaluate("b.pfl")
    page.click('#explore')
    page.locator('[data-key="Low"]').first.click()
    assert page.locator('#topic').inner_text()=='Low EQ'
    page.click('#close')
    page.click('#rec')
    do(0,'midi({data:[182,31,0]})')
    do(1,'a.play()')
    do(2,'midi({data:[177,15,0]})')
    do(3,'b.sync()')
    do(4,'b.play()')
    do(5,'setRange(cross,0)')
    do(6,'setRange($("#low0"),-30)')
    do(7,'setRange($("#low1"),0)')
    do(8,'setRange(cross,100)')
    assert page.evaluate('Math.abs(a.bpm-b.bpm)<.01')
    page.click('#rec')
    page.wait_for_selector('#download:visible')
    assert page.evaluate("fetch($('#download').href).then(r=>r.blob()).then(b=>b.size>1000)")
    assert page.evaluate("fetch($('#download').href).then(r=>r.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf)).then(buf=>buf.getChannelData(0).some(x=>Math.abs(x)>.05))")
    page.click('#pair')
    page.click('nav button:nth-child(2)')
    page.wait_for_function('menu.value==="4"')
    page.locator('#files').set_input_files(str(root/'content/3.wav'))
    page.locator('.song').last.locator('button').first.click()
    page.wait_for_function('a.id===6')
    page.locator('.song').last.locator('input').fill('85')
    page.locator('.song').last.locator('input').press('Tab')
    page.get_by_role('button',name='Add Glass Arcade to set').click()
    page.get_by_role('button',name='Add 3.wav to set').click()
    page.get_by_role('button',name='Move 3.wav up').click()
    page.locator('#setlist select').first.select_option('5')
    assert '3.wav' in page.locator('#setlist li').first.inner_text()
    assert page.locator('#energyCurve span').first.get_attribute('title')=='3.wav · 5/5'
    page.reload(timeout=90000)
    page.wait_for_function('a.buffer && b.buffer && b.peaks.length')
    page.click('#toggleSet')
    assert page.locator('#setlist select').first.input_value()=='5'
    load=page.get_by_role('button',name='Load 3.wav on B')
    assert load.is_disabled()
    page.locator('#files').set_input_files(str(root/'content/3.wav'))
    assert page.locator('.song').last.locator('input').input_value()=='85'
    load.click()
    page.wait_for_function('b.id===6')
    page.get_by_role('button',name='Remove 3.wav').click()
    assert page.locator('#setlist li').count()==1
    for title in ['Velvet Line','Night Bus','Slipstream']:
        page.get_by_role('button',name='Add '+title+' to set').click()
    hints=page.locator('.transition').all_text_contents()
    assert 'EQ blend' in hints[0] and '+1.7%' in hints[0]
    assert 'Quick cut' in hints[1]
    assert 'Shared pulse' in hints[2] and 'Em' in hints[2] and 'energy lift' in hints[2]
    page.locator('#planner').screenshot(path='/tmp/set-preview.png')
    page.get_by_role('button',name='Move Slipstream up').click()
    assert 'outgoing' in page.locator('.transition').last.inner_text()
    page.click('nav button:nth-child(3)')
    page.set_viewport_size({'width':1100,'height':800})
    assert page.evaluate('document.body.scrollWidth<=1100')
    assert not errors,errors
    browser.close()
    print('Browser tests passed')
