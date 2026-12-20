from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=None if os.getenv('DM_BUNDLED_BROWSER') else shutil.which('chromium'),headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':960})
    errors=[]
    page.on('pageerror',lambda e: (print(e),errors.append(e)))
    page.route('https://studio.test/', lambda r:r.fulfill(path=str(root/'dist/DeckMentor.html'),content_type='text/html; charset=utf-8'))
    page.goto('https://studio.test/',timeout=90000)
    page.set_default_timeout(30000)
    page.wait_for_function('a.buffer && b.buffer && b.peaks.length')
    page.wait_for_function("document.querySelector('.sectionStrip').children.length===4")
    page.screenshot(path='/tmp/preview.png')
    page.locator('.sectionStrip').first.locator('button').nth(1).click()
    assert page.evaluate('a.time()===16')
    page.evaluate('a.seek(0)')
    page.evaluate('a.seek(3);midi({data:[0x97,0,127]});a.seek(1);midi({data:[0x97,0,0]})')
    assert page.evaluate('a.time()===1 && !b.track.pads[0]')
    page.locator('.pads button').first.click()
    assert page.evaluate('a.time()===3')
    page.locator('.loop').first.click()
    page.locator('.pads button').nth(1).click()
    page.locator('.cue').first.click()
    page.evaluate('midi({data:[0x97,1,127]})')
    assert page.evaluate('a.time()===3 && a.loop===5')
    page.locator('.cue').first.click()
    page.evaluate('midi({data:[0x97,8,127]})')
    assert page.evaluate('!a.track.pads[0]')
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
    fake_midi=("""() => {
        window.sb={name:'Pioneer DDJ-SB',state:'connected'};
        window.otherSB={name:'DDJ-SB2',state:'connected'};
        window.access={inputs:new Map([[1,sb],[2,otherSB]])};
        Object.defineProperty(navigator,'requestMIDIAccess',{value:async()=>access});
    }""")
    page.evaluate(fake_midi)
    page.click('#checkDevice')
    page.wait_for_function('sb.onmidimessage===midi && !otherSB.onmidimessage')
    page.check('#testMidi')
    before=page.evaluate('cross.value')
    page.evaluate('sb.onmidimessage({data:[182,31,127]})')
    assert page.evaluate('cross.value')==before
    assert 'Crossfader' in page.locator('#midiEvent').inner_text()
    page.evaluate('sb.onmidimessage({data:[152,0,127]})')
    assert page.evaluate('!b.track.pads[0]')
    assert 'Deck B · Pad 1' in page.locator('#midiEvent').inner_text()
    page.evaluate('sb.onmidimessage({data:[177,15,0]})')
    assert 'B1 0F 00' in page.locator('#midiEvent').inner_text()
    page.evaluate('sb.onmidimessage({data:[182,23,0]})')
    assert 'Filter' in page.inner_text('#midiEvent')
    assert page.input_value('#filter0')=='0'
    page.evaluate("""()=>{
        const send=(s,k,v)=>sb.onmidimessage({data:[s,k,v],target:sb});
        send(182,31,64);
        if(document.querySelector('#rangeProgress').value!==0)throw Error('Partial range passed');
        send(182,31,0);send(182,31,64);
        for(let i=0;i<2;i++){
            for(const [status,key] of [[176+i,0],[182,23+i],[176+i,15],[176+i,19]]){
                for(const v of [0,127,key===19?0:64])send(status,key,v);
            }
            send(144+i,11,127);send(144+i,84,127);
        }
    }""")
    assert '13/13' in page.inner_text('#rangePrompt')
    assert page.evaluate('!a.source&&!b.source&&!a.pfl&&!b.pfl')
    assert page.evaluate('cross.value')==before
    page.locator('#explorer').screenshot(path='/tmp/controller.png')
    page.evaluate('sb.onmidimessage({data:[177,88,45]})')
    assert 'Unmapped' in page.locator('#midiEvent').inner_text()
    page.evaluate("sb.state='disconnected';access.onstatechange()")
    assert page.evaluate('sb.onmidimessage===null')
    assert page.evaluate("document.querySelector('#rangeProgress').value===0")
    page.evaluate("sb.state='connected';access.onstatechange()")
    page.click('#close')
    page.wait_for_function("!document.querySelector('#testMidi').checked")
    page.evaluate('sb.onmidimessage({data:[182,31,127]})')
    assert page.evaluate('cross.value')=='100'
    page.click('#rec')
    do(0,'midi({data:[182,31,0]})')
    do(1,'a.play()')
    page.wait_for_timeout(4200)
    do(2,'midi({data:[177,15,0]})')
    do(3,'b.sync()')
    do(4,'b.play()')
    do(5,'setRange(cross,0)')
    page.wait_for_timeout(2200)
    do(6,'setRange($("#low0"),-30)')
    do(7,'setRange($("#low1"),0)')
    do(8,'setRange(cross,100)')
    assert page.evaluate('Math.abs(a.bpm-b.bpm)<.01')
    page.click('#rec')
    page.wait_for_selector('#download:visible')
    assert page.evaluate("fetch($('#download').href).then(r=>r.blob()).then(b=>b.size>1000)")
    assert page.evaluate("fetch($('#download').href).then(r=>r.arrayBuffer()).then(buf=>ctx.decodeAudioData(buf)).then(buf=>buf.getChannelData(0).some(x=>Math.abs(x)>.05))")
    page.wait_for_selector('#blends button')
    assert 'Beats together' in page.locator('#blends').inner_text()
    assert 'Sync used' in page.locator('#blends').inner_text()
    assert '100% in time' in page.locator('#blends .score').inner_text()
    page.click('#blends button')
    assert page.evaluate("document.querySelector('audio').paused")
    page.evaluate('a.pause();b.pause()')
    page.click('#blends button')
    page.wait_for_function("!document.querySelector('audio').paused && document.querySelector('audio').currentTime>1 && document.querySelector('#msg').innerText.includes('Replaying')")
    page.evaluate("document.querySelector('audio').pause()")
    page.screenshot(path='/tmp/review.png')
    page.click('#focus summary')
    assert '1 with Sync' in page.locator('#focus').inner_text()
    assert 'Beatmatch by ear' in page.locator('#focus button').first.inner_text()
    page.locator('#focus').screenshot(path='/tmp/focus.png')
    page.click('#focus summary')
    assert page.locator('#mixMap .markers button').count()==1
    page.click('#mixMap .markers button')
    page.wait_for_function("!document.querySelector('audio').paused")
    page.locator('#mixMap canvas').click(position={'x':40,'y':20})
    page.wait_for_function("document.querySelector('#msg').innerText.includes('selected time')")
    page.evaluate("document.querySelector('audio').pause()")
    page.click('#practiceSummary')
    assert page.locator('#practiceList h3').count()==6
    assert 'Foundations' in page.locator('#practiceList h3').first.inner_text()
    assert '1 / 3 since Monday' in page.inner_text('#weekCount')
    page.select_option('#weeklyGoal','1')
    assert 'Goal met' in page.inner_text('#weekCount')
    assert '1 of 16' in page.locator('#practiceSummary').inner_text()
    assert '1 logged' in page.locator('#practiceList').inner_text()
    page.click('#practiceSummary')
    page.click('#blends .drill')
    assert page.locator('#title').inner_text()=='Bass swap'
    page.click('#pair')
    page.click('nav button:nth-child(2)')
    page.wait_for_function('menu.value==="4"')
    page.wait_for_function('a.id===0 && b.id===1 && !b.lock && a.time()===0 && b.time()===0 && b.rate===1')
    page.evaluate('a.play();b.play()')
    page.wait_for_function("document.querySelector('#timing').innerText.includes('Speed B up')")
    page.evaluate('b.sync()')
    page.wait_for_function("document.querySelector('#timing').innerText.includes('lined up')")
    page.evaluate('b.seek(b.time()+.125)')
    page.wait_for_function("document.querySelector('#timing').innerText.includes('− Nudge')")
    page.evaluate('b.seek(b.time()-.25)')
    page.wait_for_function("document.querySelector('#timing').innerText.includes('+ Nudge')")
    page.select_option('#mode',label='Ear training')
    page.wait_for_selector('#timing',state='hidden')
    page.select_option('#mode',label='Full guide')
    page.evaluate('a.pause();b.pause()')
    page.locator('#files').set_input_files(str(root/'content/3.wav'))
    page.locator('.song').last.get_by_role('button',name='Load A').click()
    page.wait_for_function('a.id===6')
    page.wait_for_function("tracks[6].analysis==='Estimated BPM'")
    assert abs(page.evaluate("tracks[6].bpm")-85)<.4
    key=page.get_by_label('Key for 3.wav')
    assert key.input_value() in ('Em','')
    key.select_option('C')
    page.locator('.song').last.get_by_title('Double BPM').click()
    assert abs(page.evaluate('tracks[6].bpm')-170)<.8
    page.locator('.song').last.get_by_title('Halve BPM').click()
    page.locator('.song').last.locator('input').fill('86')
    page.locator('.song').last.locator('input').press('Tab')
    assert page.evaluate('a.bpm')==86
    page.locator('.song').last.locator('input').fill('85')
    page.locator('.song').last.locator('input').press('Tab')
    grid=page.locator('.gridPanel').first
    page.evaluate('a.seek(2.814)')
    grid.locator('summary').click()
    grid.locator('.findBeat').click()
    assert page.evaluate('a.track.anchor==null')
    page.evaluate('a.seek(2.814)')
    grid.locator('.markBeat').click()
    page.wait_for_function('a.track.anchor===2.814 && a.beats===0')
    grid.get_by_text('+10 ms').click()
    page.wait_for_function('Math.abs(a.track.anchor-2.824)<.0001')
    page.evaluate('a.seek(2.824+60/85)')
    page.locator('.loop').first.click()
    assert page.evaluate('Math.abs(a.loop-2.824-5*60/85)<.0001')
    page.locator('.loop').first.click()
    page.evaluate('a.seek(2.824)')
    page.wait_for_function("document.querySelector('.gridPanel output').textContent.includes('2.824')")
    grid.screenshot(path='/tmp/grid.png')
    page.evaluate('a.play()')
    page.wait_for_function("document.querySelector('.markBeat').disabled")
    page.evaluate('a.pause()')
    page.locator('.sectionStrip').first.locator('button').first.click()
    assert page.evaluate('Math.abs(a.time()-2.824)<.0001')
    page.evaluate('a.seek(2.5);midi({data:[0x97,3,127]})')
    page.get_by_role('button',name='Add Glass Arcade to set').click()
    page.get_by_role('button',name='Add 3.wav to set').click()
    page.get_by_role('button',name='Move 3.wav up').click()
    page.locator('#setlist select').first.select_option('5')
    assert '3.wav' in page.locator('#setlist li').first.inner_text()
    assert page.locator('#energyCurve span').first.get_attribute('title')=='3.wav · 5/5'
    page.reload(timeout=90000)
    page.wait_for_function('a.buffer && b.buffer && b.peaks.length')
    assert page.evaluate('!a.track.pads[0] && a.track.pads[1].loop')
    page.locator('.pads button').nth(1).click(modifiers=['Shift'])
    assert page.evaluate('!a.track.pads[1]')
    page.click('#toggleSet')
    assert page.locator('#setlist select').first.input_value()=='5'
    load=page.get_by_role('button',name='Load 3.wav on B')
    assert load.is_disabled()
    page.evaluate(fake_midi)
    page.click('#midi')
    page.wait_for_function('sb.onmidimessage===midi')
    page.get_by_role('button',name='Party',exact=True).click()
    assert page.locator('#stage0').is_disabled()
    assert 'Reselect' in page.locator('#partyDetail').inner_text()
    page.click('#checkTitle')
    assert '1 missing file' in page.locator('#checkWarnings').inner_text()
    page.check('#heardMaster')
    page.check('#testedControls')
    page.check('#split')
    page.wait_for_selector('#heardCue:visible')
    assert not page.is_checked('#heardMaster')
    assert 'Headphones only' in page.locator('#checkWarnings').inner_text()
    page.uncheck('#split')
    page.evaluate("sb.state='disconnected';access.onstatechange()")
    page.wait_for_function("!document.querySelector('#testedControls').checked")
    page.click('#checkTitle')
    page.locator('#files').set_input_files(str(root/'content/3.wav'))
    assert page.locator('.song').last.locator('input').input_value()=='85'
    assert page.get_by_label('Key for 3.wav').input_value()=='C'
    assert 'Relative keys' in page.locator('.transition').first.inner_text()
    load.click()
    page.wait_for_function('b.id===6')
    page.evaluate('midi({data:[0x98,3,127]})')
    assert page.evaluate('b.time()===2.5 && Math.abs(b.track.anchor-2.824)<.0001')
    page.evaluate('b.seek(2.824);a.seek(0);b.sync()')
    assert page.evaluate('Math.abs(b.aligned()-2.824)<.001')
    page.locator('.gridPanel').last.locator('summary').click()
    page.locator('.clearBeat').last.click()
    assert page.evaluate('b.track.anchor===null && !b.lock')
    page.locator('.phrases').last.wait_for(state='hidden')
    page.locator('.gridPanel').last.locator('summary').click()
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
    page.get_by_role('button',name='Party',exact=True).click()
    assert page.locator('#pair').is_hidden()
    page.click('#partyQueue button:first-child')
    assert page.locator('#partyName').inner_text()=='Glass Arcade'
    page.evaluate('a.play()')
    page.wait_for_function("document.querySelector('#stage0').disabled")
    page.click('#skipTrack')
    assert page.locator('#partyName').inner_text()=='Velvet Line'
    page.evaluate('a.pause()')
    page.wait_for_function("!document.querySelector('#stage0').disabled")
    page.click('#partyQueue button:first-child')
    page.click('#stage0')
    page.wait_for_function('a.id===0')
    page.evaluate('a.play()')
    page.click('#suggestion summary')
    page.wait_for_function("document.querySelector('#pickSuggestion').textContent==='Select Velvet Line'")
    page.select_option('#energyGoal','-1')
    assert 'EQ blend' in page.inner_text('#suggestionNote')
    page.click('#pickSuggestion')
    assert page.inner_text('#partyName')=='Velvet Line'
    assert page.evaluate('!!a.source && !b.source && setPlanner.entries()[0].name==="Glass Arcade"')
    page.locator('#party').screenshot(path='/tmp/suggestion.png')
    page.click('#suggestion summary')
    page.click('#stage1')
    page.wait_for_function('b.id===1 && !b.source && !!a.source')
    page.evaluate('a.seek(a.buffer.duration-18)')
    page.wait_for_selector('#remaining0.ending')
    page.screenshot(path='/tmp/party.png')
    page.click('#checkTitle')
    assert 'missing file' not in page.locator('#checkWarnings').inner_text()
    page.check('#heardMaster')
    page.check('#testedControls')
    page.check('#checkedSet')
    assert '3/3' in page.locator('#checkTitle').inner_text()
    page.locator('#soundCheck').screenshot(path='/tmp/sound-check.png')
    page.click('#checkAgain')
    assert '0/3' in page.locator('#checkTitle').inner_text()
    page.evaluate('a.pause()')
    page.wait_for_function("!document.querySelector('#stage0').disabled")
    page.click('nav button:nth-child(4)')
    page.click('#practiceSummary')
    assert '1 logged' in page.locator('#practiceList').inner_text()
    assert '1 / 1' in page.inner_text('#weekCount')
    page.click('#focus summary')
    assert '100%' in page.locator('#focus span').inner_text()
    page.click('.clearScores')
    assert page.locator('#focus').is_hidden()
    page.locator('#practiceList button').filter(has_text='Phrase launch').click()
    assert page.locator('#title').inner_text()=='Phrase launch'
    for drill,bpm in [('Double-time handoff',85),('Pop to electronic cut',104)]:
        page.select_option('#course',label=drill)
        page.click('#drillPair')
        page.wait_for_function('step===1')
        do(1,'a.play()')
        page.wait_for_timeout(420)
        page.evaluate('a.seek(15);b.play()')
        page.wait_for_function("document.querySelector('#feedback').innerText.includes('Cue B')")
        assert page.evaluate('step===2')
        page.evaluate("b.find('.cue').click()")
        page.wait_for_function('!wasB')
        if bpm==104:
            page.evaluate('setRange(cross,100);a.seek(32*60/104);b.play()')
            page.wait_for_function("document.querySelector('#feedback').innerText.includes('Cue B')")
            assert page.evaluate('step===2')
            page.evaluate("b.find('.cue').click();setRange(cross,-100)")
        page.evaluate(f'a.seek(32*60/{bpm});b.play()')
        if bpm==104:
            page.evaluate('setRange(cross,100)')
        page.wait_for_function('step===3')
        if bpm==85:
            do(3,'setRange(cross,0)')
            do(4,'setRange(cross,100)')
        page.click('#next')
        assert page.locator('#step').inner_text()=='Complete'
        page.evaluate('a.pause();b.pause()')
    page.select_option('#course',label='Half-time bass swap')
    page.click('#drillPair')
    page.wait_for_function('step===1')
    do(1,'a.play()')
    do(2,'setRange($("#low1"),-30)')
    page.wait_for_timeout(450)
    do(3,'a.seek(32*60/170);b.play()')
    page.evaluate('setRange(cross,0);b.seek(b.time()+.095)')
    page.wait_for_function("document.querySelector('#feedback').innerText.includes('Nudge')")
    assert page.evaluate('step===4 && held===0')
    page.evaluate('b.seek(b.time()-.095)')
    page.wait_for_function('step===5')
    do(5,'setRange($("#low0"),-30)')
    do(6,'setRange($("#low1"),0)')
    do(7,'setRange(cross,100)')
    page.click('#next')
    assert page.locator('#step').inner_text()=='Complete'
    page.evaluate('a.pause();b.pause()')
    page.click('#next')
    assert page.locator('#title').inner_text()=='Mix your own pair'
    page.wait_for_function("document.querySelector('#feedback').innerText.includes('different local')")
    page.evaluate("""async()=>{
        setPlanner.attach(new File([tracks[6].file],'second.wav',{type:'audio/wav'}));
        tracks[7].bpm=85;
        await Promise.all([a.load(6),b.load(7)]);
    }""")
    page.wait_for_function("document.querySelector('#feedback').innerText.includes('Set beat 1')")
    page.evaluate('editGrid(a,1);editGrid(b,2)')
    page.wait_for_function('step===1')
    page.locator('.sectionStrip').first.locator('button').first.click()
    page.locator('.sectionStrip').last.locator('button').first.click()
    do(1,'setRange(cross,-100)')
    do(2,'a.play()')
    page.evaluate('b.play()')
    page.wait_for_function("document.querySelector('#feedback').innerText.includes('Missed')")
    do(3,'b.pause();b.seek(2);a.seek(1+32*60/85);b.play()')
    do(4,'setRange(cross,0)')
    do(5,'setRange(cross,100)')
    page.click('#next')
    assert page.locator('#step').inner_text()=='Complete'
    page.evaluate('a.pause();b.pause()')
    page.click('#next')
    assert page.inner_text('#title')=='Space for the lead'
    page.evaluate('reset();setRange(cross,-100)')
    page.wait_for_function('a.id===0 && b.id===1 && a.buffer && b.buffer')
    do(0,'a.play()')
    do(1,'setRange($("#echo0"),20)')
    do(2,'setRange($("#echo0"),0)')
    do(3,'midi({data:[182,24,100]})')
    do(4,'b.sync()')
    do(5,'b.play()')
    do(6,'setRange(cross,0)')
    page.screenshot(path='/tmp/lead.png')
    do(7,'setRange($("#mid0"),-12)')
    do(8,'setRange($("#low0"),-30)')
    do(9,'midi({data:[182,24,64]})')
    do(10,'setRange(cross,100)')
    do(11,'setRange($("#low0"),0);setRange($("#mid0"),0)')
    page.click('#next')
    page.evaluate('a.pause();b.pause()')
    page.click('#next')
    assert page.locator('#practice').get_attribute('open') is not None
    page.click('nav button:nth-child(3)')
    page.set_viewport_size({'width':1100,'height':800})
    assert page.evaluate('document.body.scrollWidth<=1100')
    # Render the actual channel graph so the controls must change the sound.
    levels=page.evaluate("""async()=>{
      async function render(hz,value,repeat=0){
        const c=new OfflineAudioContext(1,24000,48000);
        const tone=c.createOscillator();
        tone.frequency.value=hz;
        const filter=document.createElement('input'),echo=document.createElement('input');
        filter.value=value;
        channelEffects(c,tone,filter,echo).connect(c.destination);
        echo.value=repeat;
        echo.oninput();
        tone.start(.1);
        tone.stop(.2);
        const wave=(await c.startRendering()).getChannelData(0);
        const peak=at=>Math.max(...wave.slice(at,at+1200));
        return [peak(6500),peak(18500)];
      }
      return Promise.all([render(80,0,30),render(80,100),render(8000,-100),
                          render(8000,100),render(80,-100)]);
    }""")
    assert levels[0][0]>.99 and .29<levels[0][1]<.31,levels
    assert levels[1][0]<.01 and levels[2][0]<.01,levels
    assert levels[3][0]>.7 and levels[4][0]>.7,levels
    assert not errors,errors
    browser.close()
    print('Browser tests passed')
