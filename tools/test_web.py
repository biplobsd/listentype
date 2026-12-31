#!/usr/bin/env python3
"""Smoke-test the static web build and the Android WebView assets with Playwright."""
import functools
import http.server
import json
import pathlib
import socketserver
import sys
import threading
import urllib.request
from contextlib import contextmanager

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


@contextmanager
def serve(directory):
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield 'http://127.0.0.1:%d/' % server.server_address[1]
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


def track_errors(page):
    errors = []

    def on_response(response):
        if response.status >= 400:
            errors.append('HTTP %d: %s' % (response.status, response.url))

    def on_request_failed(request):
        failure = request.failure or ''
        if 'ERR_ABORTED' not in failure:
            errors.append('request failed: %s (%s)' % (request.url, failure))

    page.on('pageerror', lambda error: errors.append('pageerror: %s' % error))
    page.on('response', on_response)
    page.on('requestfailed', on_request_failed)
    return errors


def assert_no_errors(errors, label):
    if errors:
        raise AssertionError('%s errors:\n  %s' % (label, '\n  '.join(errors)))


def http_ok(base, path):
    with urllib.request.urlopen(base + path, timeout=10) as response:
        if response.status != 200:
            raise AssertionError('%s returned HTTP %d' % (path, response.status))


def check_static_files(site):
    index = (site / 'index.html').read_text(encoding='utf-8')
    assert 'android-bridge.js' not in index, 'web build should not load android-bridge.js'
    assert '<meta name="lt-version"' in index, 'web build is missing lt-version meta'
    assert (site / '.nojekyll').exists(), 'web build is missing .nojekyll'
    assert (site / 'icon.png').exists(), 'web build is missing icon.png'
    assert (site / 'privacy.html').exists(), 'web build is missing privacy.html'


def close_tour(page):
    page.locator('.tr').first.wait_for(state='visible', timeout=8000)
    assert page.locator('.tr .tr-card').first.is_visible(), 'guided tour card is not visible'
    for _ in range(12):
        if page.locator('.tr').count() == 0:
            break
        button = page.locator('.tr .tr-go').last
        label = button.inner_text().strip()
        button.click()
        if label == 'Start practising' or page.locator('.tr').count() == 0:
            break
        page.wait_for_timeout(400)
    page.wait_for_function("() => !document.querySelector('.tr')", timeout=8000)


def check_web(browser, site):
    base = None
    with serve(site) as base:
        for path in ['index.html', 'ui.css', 'ui.js', 'content.json', 'icon.png', 'privacy.html']:
            http_ok(base, path)
        for n in range(7):
            http_ok(base, 'voice/g%d.mp3' % n)

        context = browser.new_context(viewport={'width': 1024, 'height': 800})
        page = context.new_page()
        errors = track_errors(page)
        page.goto(base + 'index.html', wait_until='load')
        close_tour(page)

        page.locator('#quiz').wait_for(state='visible', timeout=5000)
        assert page.locator('#empty').is_hidden(), 'empty state is still shown after auto-loading content'
        stored = page.evaluate("localStorage.getItem('listen-type-content-v1')")
        assert stored and '"sentences"' in stored, 'content.json was not auto-loaded on web'
        summary = page.locator('#contentSummary').text_content()
        assert 'practice sentences' in summary, 'content summary does not reflect loaded pack'
        assert int(page.evaluate("contentCount()")) > 0, 'content pack has no entries'

        # Cycle theme to dark, reload, and confirm it persists.
        for _ in range(3):
            if page.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark':
                break
            page.click('#themeBtn')
        assert page.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark', 'theme did not switch to dark'
        assert page.evaluate("document.documentElement.style.colorScheme") == 'dark', 'colorScheme did not switch to dark'
        page.reload(wait_until='load')
        page.wait_for_timeout(300)
        assert page.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark', 'dark theme did not persist after reload'
        assert page.evaluate("document.documentElement.style.colorScheme") == 'dark', 'colorScheme did not persist after reload'
        page.locator('#quiz').wait_for(state='visible', timeout=5000)
        assert 'practice sentences' in page.locator('#contentSummary').text_content(), 'content disappeared after reload'

        # Reveal the answer, then submit it.
        assert page.locator('#reveal').is_visible(), 'reveal button is not available'
        page.click('#reveal')
        page.wait_for_timeout(300)
        assert page.locator('#learn').is_visible(), 'answer panel is not shown after reveal'
        answer = page.locator('#lText').inner_text().strip()
        assert answer, 'answer text is empty after reveal'
        page.fill('#ans', answer)
        page.click('#check')
        page.wait_for_timeout(300)
        assert_no_errors(errors, 'web')
        context.close()


def check_android(browser, assets):
    content = (assets / 'content.json').read_text(encoding='utf-8')
    mock = (
        'window.AndroidApp={defaultContent:()=>%s,'
        'voices:()=>\'[{"name":"English (UK)","voiceURI":"a","lang":"en-GB","localService":true}]\','
        'speak:(i)=>setTimeout(()=>window.__tts.ev(i,\'end\'),20),'
        'stop:()=>{},systemDark:()=>false,setBars:()=>{},statusBarDp:()=>12,'
        'version:()=>\'1.0\',share:()=>{},saveFile:()=>{}};'
    ) % json.dumps(content)
    context = browser.new_context(viewport={'width': 412, 'height': 800})
    page = context.new_page()
    errors = track_errors(page)
    page.add_init_script("try{localStorage.setItem('lt-tour-v1','1')}catch(e){}")
    page.add_init_script(mock)
    with serve(assets) as base:
        page.goto(base + 'index.html', wait_until='load')
        page.locator('#quiz').wait_for(state='visible', timeout=5000)
        assert page.locator('#empty').is_hidden(), 'Android mock shows the empty state'
        assert '"sentences"' in page.evaluate("localStorage.getItem('listen-type-content-v1')"), 'Android bridge did not seed content'
        assert page.evaluate("document.documentElement.getAttribute('data-theme')") == 'light', 'Android system theme was not applied'
        page.click('#themeBtn')
        page.click('#themeBtn')
        assert page.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark', 'Android theme toggle did not reach dark'
        about = page.locator('.about .who small').text_content()
        assert 'v1.0' in about and 'Web ·' not in about, 'Android About version string is wrong: %r' % about
        page.click('#speak')
        page.wait_for_timeout(400)
        assert_no_errors(errors, 'android-mock')
    context.close()


def main():
    site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / '_site').resolve()
    assets = ROOT / 'app' / 'src' / 'main' / 'assets'
    if not (site / 'index.html').is_file():
        raise SystemExit('Missing %s; run: bash build_web.sh %s' % (site / 'index.html', site))
    check_static_files(site)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            check_web(browser, site)
            check_android(browser, assets)
        finally:
            browser.close()
    print('OK web smoke tests passed:', site)


if __name__ == '__main__':
    main()
