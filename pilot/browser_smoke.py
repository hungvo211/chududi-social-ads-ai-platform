"""Optional Chromium E2E. Install playwright and Chromium first; runs only on localhost."""
import os
import socket
import threading
import time
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import uvicorn
from playwright.sync_api import sync_playwright
from .app import create_app

def main():
    with TemporaryDirectory() as tmp:
        pwd="browser-test-synthetic-only"
        server=uvicorn.Server(uvicorn.Config(create_app(tmp+"/ui.sqlite",pwd),host="127.0.0.1",port=0,log_level="error",access_log=False))
        sock=socket.socket()
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
        thread=threading.Thread(target=server.run,kwargs={"sockets":[sock]},daemon=True)
        thread.start()
        url=f"http://127.0.0.1:{port}"
        try:
            for _ in range(60):
                try:
                    with urlopen(url+"/health",timeout=1) as r:
                        assert r.status==200
                    break
                except OSError: time.sleep(.25)
            else: raise RuntimeError("Local server unavailable")
            with sync_playwright() as p:
                path=os.getenv("CHROMIUM_PATH")
                b=p.chromium.launch(**({"executable_path":path} if path else {}),headless=True,args=["--no-sandbox"])
                page=b.new_page(viewport={"width":1440,"height":1000})
                errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
                page.goto(url);page.locator("#tree [data-go='da-nang']").click();page.locator("[data-tab=market]").click()
                page.goto(url+"/sandbox")
                page.locator("#password").fill(pwd)
                page.get_by_role("button",name="Đăng nhập").click()
                page.get_by_role("heading",name="Tổng quan").wait_for()
                page.get_by_role("button",name="Tạo tin nhắn demo").click()
                page.locator('select[name="account"]').select_option("fb-a")
                page.locator('input[name="label"]').fill("Khách UI E2E")
                page.get_by_role("button",name="Tiếp nhận tin nhắn").click()
                page.get_by_role("heading",name="Khách UI E2E").wait_for()
                page.get_by_role("button",name="Chạy AI mẫu").click()
                page.get_by_role("button",name="Xử lý mô phỏng").click()
                page.get_by_text("Phản hồi mô phỏng",exact=False).wait_for()
                page.get_by_role("button",name="Tạo báo giá").click()
                page.locator("#confirm-guest").check()
                page.get_by_role("button",name="Yêu cầu booking").click()
                page.get_by_role("button",name="Duyệt booking").click()
                page.get_by_role("button",name="Xử lý mô phỏng").click()
                page.get_by_text("Booking MOCK-",exact=False).wait_for()
                if os.getenv("PILOT_SCREENSHOT"): page.screenshot(path=os.environ["PILOT_SCREENSHOT"],full_page=True)
                page.get_by_role("button",name="Quảng cáo",exact=True).click()
                page.get_by_role("row").filter(has_text="Summer search").get_by_role("button",name="Tối ưu mẫu").click()
                page.get_by_role("row").filter(has_text="Summer search").get_by_text("paused",exact=True).wait_for()
                page.get_by_role("button",name="Đăng xuất").click()
                page.locator("#username").select_option("reception")
                page.locator("#password").fill(pwd)
                page.get_by_role("button",name="Đăng nhập").click()
                page.get_by_role("button",name="InnSync Inbox · mock").click()
                page.get_by_role("button").filter(has_text="Khách UI E2E").click()
                page.get_by_text("Booking MOCK-",exact=False).wait_for()
                assert page.locator("#property option").count()==1
                assert not errors,errors
                b.close()
                print("Chromium E2E: intake → AI command → quote → approval → mock booking → ads pause → receptionist same conversation. PASS")
        finally:
            server.should_exit=True
            thread.join(timeout=5)
            sock.close()
if __name__=="__main__": main()
