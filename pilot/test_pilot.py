import unittest
from datetime import date,timedelta
from tempfile import TemporaryDirectory
from fastapi.testclient import TestClient
from .app import create_app
from .db import now

PWD="demo-test-only-password"
class PilotTests(unittest.TestCase):
    def setUp(self):
        self.dir=TemporaryDirectory()
        self.path=self.dir.name+"/pilot.sqlite"
        self.app=create_app(self.path,PWD)
        self.c=TestClient(self.app)
        self.op=self.login("operator")
        self.rec=self.login("reception")
        self.foreign=self.login("other")
        self.r="/api/p/hotel-a"
        self.data={"account_id":"fb-a","event_ref":"event1","thread_ref":"thread1","contact_ref":"contact1","label":"Demo guest","body":"Hoi gia phong","campaign_ref":"campaign-demo"}
    def tearDown(self): self.c.close();self.dir.cleanup()
    def login(self,user):
        r=self.c.post("/api/login",json={"username":user,"password":PWD})
        self.assertEqual(r.status_code,200,r.text)
        return {"Authorization":"Bearer "+r.json()["token"]}
    def post(self,path,data=None,h=None,status=200):
        r=self.c.post(path,json=data or {},headers=h or self.op)
        self.assertEqual(r.status_code,status,r.text);return r.json()
    def get(self,path,h=None,status=200):
        r=self.c.get(path,headers=h or self.op)
        self.assertEqual(r.status_code,status,r.text);return r.json()
    def intake(self, data=None):
        return self.post("/api/intake",data or self.data)
    def detail(self,cid,h=None): return self.get(self.r+"/conversations/"+cid,h)
    def lead(self,cid): return self.detail(cid)["lead"]["id"]
    def quote(self,lead):
        return self.post(self.r+"/leads/"+lead+"/quote",{"arrival":(date.today()+timedelta(days=2)).isoformat(),"nights":2})
    def book(self,cid,key="book-1"):
        l=self.lead(cid);q=self.quote(l)
        b=self.post(self.r+"/leads/"+l+"/booking",{"quote_id":q["id"],"customer_confirmed":True,"request_key":key},self.rec)
        return l,q,b
    def test_auth_required(self):
        self.assertEqual(self.c.get(self.r+"/dashboard").status_code,401)
    def test_wrong_password(self):
        self.assertEqual(self.c.post("/api/login",json={"username":"operator","password":"bad"}).status_code,401)
    def test_logout_revocation(self):
        self.post("/api/logout",h=self.rec)
        self.get(self.r+"/dashboard",self.rec,401)
    def test_prebooking_visible_reception_no_reservation(self):
        cid=self.intake()["conversation_id"]
        v=self.get(self.r+"/dashboard",self.rec)["conversations"][0]
        self.assertEqual(v["id"],cid);self.assertIsNone(v["reservation_id"])
        self.assertEqual(v["stage"],"new")
    def test_duplicate_event_one_message(self):
        a=self.intake();b=self.intake()
        self.assertEqual(a["conversation_id"],b["conversation_id"])
        self.assertTrue(b["duplicate"]);self.assertEqual(len(self.detail(a["conversation_id"])["messages"]),1)
    def test_conflicting_event(self):
        self.intake();self.post("/api/intake",{**self.data,"body":"different"},status=409)
    def test_followup_same_thread_and_lead(self):
        a=self.intake();lid=self.lead(a["conversation_id"])
        b=self.intake({**self.data,"event_ref":"event2","body":"Followup"})
        self.assertEqual(a["conversation_id"],b["conversation_id"])
        self.assertEqual(lid,self.lead(b["conversation_id"]))
        self.assertEqual(len(self.detail(a["conversation_id"])["messages"]),2)
    def test_wrong_thread_identity_rejected(self):
        self.intake();self.post("/api/intake",{**self.data,"event_ref":"event2","contact_ref":"wrong"},status=409)
    def test_reception_cannot_access_second_property(self):
        self.get("/api/p/hotel-b/dashboard",self.rec,403)
    def test_other_tenant_cannot_read_property(self):
        self.get(self.r+"/dashboard",self.foreign,403)
    def test_other_tenant_cannot_intake_account(self):
        self.post("/api/intake",self.data,self.foreign,404)
    def test_reception_cannot_simulate_intake(self):
        self.post("/api/intake",self.data,self.rec,403)
    def test_group_routing_hidden_and_resolved_once(self):
        data={**self.data,"account_id":"fb-group"}
        self.assertEqual(self.intake(data)["status"],"routing")
        self.get("/api/routing",self.rec,403)
        self.assertFalse(self.get(self.r+"/dashboard")["conversations"])
        a=self.post("/api/routing/fb-group/event1",{"property_id":"hotel-a"})
        b=self.post("/api/routing/fb-group/event1",{"property_id":"hotel-a"})
        self.assertEqual(a,b)
        self.post("/api/routing/fb-group/event1",{"property_id":"hotel-b"},status=409)
        self.assertEqual(len(self.detail(a["conversation_id"])["messages"]),1)
    def test_unknown_account(self):
        self.post("/api/intake",{**self.data,"account_id":"unknown"},status=404)
    def test_ai_run_idempotency_and_dispatch(self):
        cid=self.intake()["conversation_id"];url=self.r+"/conversations/"+cid+"/run"
        run=self.post(url,{"request_key":"run1"},self.rec)
        self.assertEqual(run,self.post(url,{"request_key":"run1"},self.rec))
        self.post(url,{"request_key":"run2"},self.rec,409)
        self.assertEqual(self.get(self.r+"/dashboard")["budget"]["used_units"],1)
        path=self.r+"/commands/"+run["command_id"]+"/dispatch"
        self.assertEqual(self.post(path,h=self.rec),self.post(path,h=self.rec))
        self.assertEqual(len(self.detail(cid)["messages"]),2)
        self.post(url,{"request_key":"run3"},self.rec,409)
    def test_takeover_stales_queued_ai(self):
        cid=self.intake()["conversation_id"]
        run=self.post(self.r+"/conversations/"+cid+"/run",{"request_key":"run1"})
        self.post(self.r+"/conversations/"+cid+"/assignment",{"mode":"human","expected_version":1},self.rec)
        self.post(self.r+"/commands/"+run["command_id"]+"/dispatch",h=self.rec,status=409)
        self.assertEqual(len(self.detail(cid)["messages"]),1)
        self.assertEqual(self.detail(cid)["commands"][0]["status"],"stale")
        self.post(self.r+"/conversations/"+cid+"/run",{"request_key":"run2"},self.rec,409)
    def test_stale_assignment(self):
        cid=self.intake()["conversation_id"];url=self.r+"/conversations/"+cid+"/assignment"
        self.post(url,{"mode":"human","expected_version":1})
        self.post(url,{"mode":"ai","expected_version":1},status=409)
    def test_human_reply_same_gateway(self):
        cid=self.intake()["conversation_id"]
        self.post(self.r+"/conversations/"+cid+"/reply",{"text":"Hello","request_key":"human1","expected_version":1},self.rec,409)
        self.post(self.r+"/conversations/"+cid+"/assignment",{"mode":"human","expected_version":1},self.rec)
        cmd=self.post(self.r+"/conversations/"+cid+"/reply",{"text":"Hello","request_key":"human1","expected_version":2},self.rec)
        self.post(self.r+"/commands/"+cmd["id"]+"/dispatch",h=self.rec)
        self.assertEqual(self.detail(cid)["messages"][-1]["author"],"reception")
    def test_budget_limit(self):
        cid=self.intake()["conversation_id"]
        with self.app.state.db.tx() as c: c.execute("UPDATE budget_pools SET limit_units=0 WHERE tenant_id='demo' AND property_id='hotel-a'")
        self.post(self.r+"/conversations/"+cid+"/run",{"request_key":"x"},status=409)
        self.assertFalse(self.detail(cid)["commands"])
    def test_booking_requires_approval_and_preserves_conversation(self):
        cid=self.intake()["conversation_id"];l,q,b=self.book(cid)
        self.post(self.r+"/commands/"+b["id"]+"/approve",h=self.rec,status=403)
        self.post(self.r+"/commands/"+b["id"]+"/dispatch",status=409)
        self.post(self.r+"/commands/"+b["id"]+"/approve")
        x=self.post(self.r+"/commands/"+b["id"]+"/dispatch")
        self.assertEqual(x,self.post(self.r+"/commands/"+b["id"]+"/dispatch"))
        self.assertTrue(x["result_ref"].startswith("MOCK-"))
        d=self.get(self.r+"/dashboard",self.rec)["conversations"][0]
        self.assertEqual(d["id"],cid);self.assertEqual(d["stage"],"converted");self.assertEqual(d["reservation_id"],x["result_ref"])
        self.assertEqual(d["amount_vnd"],q["amount_vnd"])
        self.assertEqual(len(self.detail(cid)["messages"]),1)
    def test_booking_request_idempotency(self):
        cid=self.intake()["conversation_id"];l,q,b=self.book(cid)
        again=self.post(self.r+"/leads/"+l+"/booking",{"quote_id":q["id"],"customer_confirmed":True,"request_key":"book-1"},self.rec)
        self.assertEqual(b["id"],again["id"])
    def test_expired_quote_blocks_dispatch(self):
        cid=self.intake()["conversation_id"];l,q,b=self.book(cid)
        self.post(self.r+"/commands/"+b["id"]+"/approve")
        with self.app.state.db.tx() as c: c.execute("UPDATE quotes SET expires_at=? WHERE id=?",(now()-1,q["id"]))
        self.assertEqual(self.post(self.r+"/commands/"+b["id"]+"/dispatch")["status"],"stale")
        self.assertIsNone(self.get(self.r+"/dashboard")["conversations"][0]["reservation_id"])
    def test_booking_not_confirmed_invalid(self):
        cid=self.intake()["conversation_id"];l=self.lead(cid);q=self.quote(l)
        self.post(self.r+"/leads/"+l+"/booking",{"quote_id":q["id"],"customer_confirmed":False,"request_key":"b"},status=422)
    def test_ads_operator_only_and_optimize_mock(self):
        path=self.r+"/campaigns/camp-2/action"
        self.post(path,{"action":"optimize"},self.rec,403)
        self.assertEqual(self.post(path,{"action":"optimize"})["status"],"paused")
        self.assertEqual(self.get(self.r+"/dashboard")["campaigns"][1]["budget_vnd"],4000000)
    def test_database_restart_persists(self):
        cid=self.intake()["conversation_id"]
        app2=create_app(self.path)
        with TestClient(app2) as c:
            self.assertEqual(c.get(self.r+"/dashboard",headers=self.rec).json()["conversations"][0]["id"],cid)
    def test_inbound_schema_rejects_scope_injection(self):
        self.post("/api/intake",{**self.data,"tenant_id":"other"},status=422)

if __name__=="__main__": unittest.main()
