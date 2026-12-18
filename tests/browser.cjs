/* Optional Playwright smoke test. The shipped HTML must work under file:// with networking off. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const url = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
const mobile = process.argv.includes('--mobile');
const software = process.argv.includes('--software');

async function run() {
    const browser = await chromium.launch({
        headless: true,
        channel: process.env.BROWSER_CHANNEL || undefined,
        args: software ? ['--disable-webgl'] : [],
    });
    try {
        const p = await browser.newPage({
            viewport: mobile ? {width: 390, height: 844} : {width: 1440, height: 810},
            isMobile: mobile, hasTouch: mobile, offline: true,
            reducedMotion: mobile ? 'reduce' : 'no-preference',
        });
        p.setDefaultTimeout(20000);
        const errors = [], network = [];
        p.on('pageerror', e => errors.push(e.message));
        p.on('request', r => { if (/^https?:/.test(r.url())) network.push(r.url()); });
        const el = s => p.locator(s).first();
        const click = s => mobile ? el(s).tap() : el(s).click();
        const text = s => el(s).textContent();

        await p.goto(url);
        await p.waitForFunction(() => document.body.dataset.ready);
        assert.equal(await p.title(), 'ASTERRA·星临');
        assert.match(await text('#filmLabel'), /落指于地球，抬头见星河/);
        assert(await el('#filmControls').isVisible());
        if (!mobile) {
            await click('#introAudio');
            await p.waitForFunction(() => document.querySelector('#introAudio').ariaPressed === 'true');
        }
        await el('#filmControls').waitFor({state:'hidden'});
        if (software) assert.equal(await el('#globe').getAttribute('data-engine'), 'canvas');
        await click('#mute');
        await click('#finder');
        await el('#cityQuery').fill('Queenstown');
        await p.keyboard.press('Enter');
        await el('#places').waitFor({state:'hidden'});
        await click('#globeDate');
        await click('[data-season="0"]');
        await click('#globeTime');
        await el('#typedTime').fill('23:15');
        await click('#timeForm button');
        const date = await text('#globeDate span');
        await click('#replayIntro');
        await click('#skipIntro');
        assert.equal(await text('#globeDate span'), date);
        assert.equal(await text('#destinationName'), '皇后镇');
        assert.equal(await text('#globeTime span'), '23:15');
        await click('#enter');
        await el('#globe').waitFor({state: 'hidden'});
        assert.equal(await text('#cityName'), '皇后镇');
        assert.equal(await text('#localTime'), '23:15');
        assert.equal(await el('#music').getAttribute('aria-pressed'), 'false');
        await click('#guide');
        await el('#figQuery').fill('南十字');
        await click('[data-fig="Cru"]');
        await p.waitForFunction(() => document.querySelector('#zh').textContent === '南十字座');
        await click('#trail');
        await el('#exposure').waitFor({state:'visible'});
        await click('#endExposure');
        await click('#place');
        await el('#globe').waitFor({state:'visible'});
        assert(await el('#filmControls').isHidden());
        assert.deepEqual(errors, []);
        assert.deepEqual(network, []);
        console.log('Passed offline browser checks', {mobile, software});
    } finally {
        await browser.close();
    }
}
run().catch(err => {console.error(err); process.exitCode = 1;});
