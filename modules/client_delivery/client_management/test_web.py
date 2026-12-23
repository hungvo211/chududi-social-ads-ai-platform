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
        # price proposals stay inside the limits: 10% a night, floor and ceiling, whole 10,000 VND
        assert js("""()=>{const c=window.__cm;return Object.values(c.H).every(h=>c.fwd(h).length===14&&c.fwd(h).every(f=>{const p=c.propose(h,f).p;
          return Math.abs(p/f.p-1)<=.1+1e-9&&(p===f.p||(p>=c.floorP(h)&&p<=c.ceilP(h)&&p%10000===0))}))}""")
        # approving a price sends a command to the price module; the price changes only when it is done, and undo restores it
        js("window.__cm.go('ks-thong-reo','price')"); before = js("window.__cm.fwd(window.__cm.H['ks-thong-reo']).map(f=>f.p)")
        now = "window.__cm.fwd(window.__cm.H['ks-thong-reo']).map(f=>f.p)"
        g.locator("[data-pall]").click(); assert js(now) == before
        assert js("window.__cm.cmdList()[0].by==='Người duyệt'||window.__cm.cmdList().some(c=>c.mod==='price'&&c.by==='Người duyệt')")
        g.wait_for_timeout(3200); assert js(now) != before and g.locator("[data-pok]").count() == 0
        g.locator("#toast button").click(); assert js(now) == before
        # a command that changes something waits for a person; a read-only one runs by itself
        js("window.__cm.go('ks-ho-may','ctl')"); count = lambda st: js(f"window.__cm.cmdList().filter(c=>c.st==='{st}').length")
        w = count("wait"); g.locator("#cx").select_option(label="Tạm dừng chiến dịch TikTok (cần duyệt)"); g.locator("#cmd button").click(); assert count("wait") == w + 1
        g.locator("#cx").select_option(label="So giá với nhóm cạnh tranh"); g.locator("#cmd button").click(); assert count("wait") == w + 1 and js("window.__cm.cmdList().some(c=>c.st==='sent'&&c.by.startsWith('Người ra lệnh'))")
        for f, vs in [("cst", ["wait", "run", "done", "fail", "all"]), ("cmo", ["ads", "price", "ota", "book", "mkt", "all"])]:
            for v in vs:
                g.locator(f"[data-f={f}][data-v={v}]").click(); assert g.locator(".cm").count() == min(14, js("window.__cm.cmdShown().length"))
        # source filter shows only cards that use that source
        js("window.__cm.go('viet-nam','perf')")
        for k in ["ads", "all"]:
            g.locator(f"[data-f=src][data-v={k}]").click(); assert g.locator("#view [data-s]:visible").count() == g.locator("#view [data-s]" if k == "all" else f"#view [data-s~={k}]").count()
        # reception sees prices but cannot approve them, and has no ads or command screen
        g.locator("#user").select_option("le-tan"); js("window.__cm.go('ks-thong-reo','price')")
        assert g.locator("[data-pok],[data-pall],[data-sug]").count() == 0 and g.locator("[data-tab=ads],[data-tab=ctl]").count() == 0
        js("window.__cm.go('ks-thong-reo','live')"); assert g.locator("[data-ok^=a]").count() == 0
        g.locator("#user").select_option("admin")
        # no sideways scroll on any screen
        for w in (360, 390, 768, 1360):
            m = page(w, 800)
            for s, ts in [("viet-nam", ["live", "market", "perf", "ctl"]), ("da-nang", ["live", "market", "perf", "ctl"]), ("kh-bien-goi", ["live", "perf", "ctl"]), ("ks-bien-goi", ["live", "inbox", "ads", "price", "perf", "ctl"])]:
                for t in ts:
                    m.evaluate(f"window.__cm.go('{s}','{t}')"); m.wait_for_timeout(120)
                    assert m.evaluate("document.documentElement.scrollWidth") <= w, (w, s, t)
                    if shots and w in (390, 1360): m.wait_for_timeout(1500 if t == "live" else 200); m.screenshot(path=f"{shots}/{w}-{s}-{t}.png", full_page=w == 1360 and t != "inbox")
            m.close()
        assert not errors, errors
        b.close(); print("Client Management web checks passed")

if __name__ == "__main__": main(*sys.argv[1:2])
