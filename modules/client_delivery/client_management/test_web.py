"""Browser checks for the Client Management interface. Needs playwright and Chromium (set CHROMIUM_PATH)."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGE = (Path(__file__).parent / "web" / "index.html").as_uri()

def main(shots=None, css=""):
    with sync_playwright() as p:
        path = os.getenv("CHROMIUM_PATH")
        b = p.chromium.launch(**({"executable_path": path} if path else {}), args=["--no-sandbox"])
        errors = []
        def page(w, h):
            g = b.new_page(viewport={"width": w, "height": h})
            g.route("**/*googleapis*/**", lambda r: r.abort())
            g.on("pageerror", lambda e: errors.append(str(e)))
            g.goto(PAGE)
            if css: g.add_style_tag(content=css)
            return g
        g = page(1360, 900)
        js = g.evaluate
        # totals add up at every level, for every period and channel
        assert js("""()=>{const c=window.__cm,near=(a,b)=>Math.abs(a-b)<1e-6*Math.max(1,a);
          for(const n of [1,7,30,90])for(const ch of ['all','google','meta','tiktok','ota']){const r=[199-n+1,199],m=i=>c.M(c.hotels(i),r,ch).rev;
            if(!near(m('viet-nam'),m('mien-bac')+m('mien-trung')+m('mien-nam')))return false;
            if(!near(m('da-lat'),m('kh-thong-reo')+m('kh-da-quy')))return false}
          const r=[170,199];return Math.abs(c.mix(c.cities('viet-nam'),'origin',r).reduce((a,x)=>a+x[1],0)-1)<1e-9}""")
        # longer period means more spend; every filter click takes effect while the page is live
        g.locator("[data-tab=perf]").click(); seen = []
        for v in ["1", "7", "30", "90"]:
            g.locator(f"[data-f=per][data-v='{v}']").click(); seen.append(g.locator(".k").inner_text())
            assert g.locator(f"[data-f=per][data-v='{v}']").get_attribute("aria-pressed") == "true"
        assert len(set(seen)) == 4
        a = g.locator(".k").inner_text(); g.locator("[data-f=ch][data-v=google]").click(); assert g.locator(".k").inner_text() != a
        g.locator("[data-f=per][data-v=tuy-chon]").click(); g.locator("#d1").fill(js("(()=>{const d=new Date();d.setDate(d.getDate()-20);return d.toISOString().slice(0,10)})()")); assert g.locator(".k").count() == 1
        # messages exist only inside one hotel
        for s in ["viet-nam", "mien-trung", "da-lat", "kh-thong-reo"]:
            js(f"window.__cm.go('{s}')"); assert g.locator("[data-tab=inbox]").count() == 0
        js("window.__cm.go('ks-thong-reo','inbox')")
        for st in ["need", "ai", "human", "booked", "all"]:
            g.locator(f"[data-f=ist][data-v={st}]").click(); assert g.locator(".th").count() == js("window.__cm.shown().length")
        g.locator(".th").first.click(); g.locator("[data-take]").click(); g.locator("#msg").fill("Chào bạn <b>x</b>"); g.wait_for_timeout(3000)
        assert g.locator("#msg").input_value().startswith("Chào"), "live refresh must not clear typing"
        g.locator("#msg").press("Enter"); assert "Chào bạn <b>x</b>" in g.locator("#ms").inner_text()
        # switching hotel resets inbox filters
        g.locator("[data-f=ist][data-v=human]").click(); js("window.__cm.go('ks-ho-may')"); assert js("window.__cm.S.ist") == "all"
        # roles see only their own hotels
        for u, n in [("am-thu", 7), ("am-bao", 5), ("le-tan", 1)]:
            g.locator("#user").select_option(u); assert js("window.__cm.hotels(window.__cm.S.scope).length") == n
            js("window.__cm.go('phu-quoc')"); assert js("window.__cm.S.scope") != "phu-quoc" and "Phú Quốc" not in g.locator("body").inner_text()
        # approve and undo
        g.locator("#user").select_option("admin"); g.locator("[data-ok^=a]").first.click(); g.locator("#toast button").click()
        # no sideways scroll on any screen
        for w in (360, 390, 768, 1360):
            m = page(w, 800)
            for s, ts in [("viet-nam", ["live", "market", "perf"]), ("da-nang", ["live", "market", "perf"]), ("kh-bien-goi", ["live", "perf"]), ("ks-bien-goi", ["live", "inbox", "ads", "perf"])]:
                for t in ts:
                    m.evaluate(f"window.__cm.go('{s}','{t}')"); m.wait_for_timeout(120)
                    assert m.evaluate("document.documentElement.scrollWidth") <= w, (w, s, t)
                    if shots and w in (390, 1360): m.wait_for_timeout(1500 if t == "live" else 200); m.screenshot(path=f"{shots}/{w}-{s}-{t}.png", full_page=w == 1360 and t != "inbox")
            m.close()
        assert not errors, errors
        b.close(); print("Client Management web checks passed")

if __name__ == "__main__": main(*sys.argv[1:2])
