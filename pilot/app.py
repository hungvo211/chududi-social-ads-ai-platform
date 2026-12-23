"""Synthetic-only local CHUDUDI pilot; no provider or AI model calls."""
from datetime import date
from pathlib import Path
from typing import Literal
import hashlib
import json
import secrets
from fastapi import FastAPI, HTTPException, Header
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from .db import Database, now, uid, token_hash, verify_password

class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")
class Login(Input):
    username: str = Field(min_length=1,max_length=80)
    password: str = Field(min_length=1,max_length=300)
class Intake(Input):
    account_id: str = Field(min_length=1,max_length=100)
    event_ref: str = Field(min_length=1,max_length=100)
    thread_ref: str = Field(min_length=1,max_length=100)
    contact_ref: str = Field(min_length=1,max_length=100)
    label: str = Field(min_length=1,max_length=100)
    body: str = Field(min_length=1,max_length=2000)
    campaign_ref: str | None = Field(None,max_length=100)
class Routing(Input):
    property_id: str
class Key(Input):
    request_key: str = Field(min_length=1,max_length=100)
class Assignment(Input):
    mode: Literal["ai","human"]
    expected_version: int = Field(ge=1)
class Reply(Key):
    text: str = Field(min_length=1,max_length=2000)
    expected_version: int = Field(ge=1)
class Quote(Input):
    arrival: date
    nights: int = Field(ge=1,le=30)
class Booking(Key):
    quote_id: str
    customer_confirmed: Literal[True]
class CampaignAction(Input):
    action: Literal["pause","resume","optimize"]

def fail(status, message): raise HTTPException(status, message)
def rows(c, sql, args=()): return [dict(r) for r in c.execute(sql,args)]
def one(c, sql, args=()): return c.execute(sql,args).fetchone()
def stable(obj): return json.dumps(obj,sort_keys=True,separators=(",",":"),ensure_ascii=False)
def digest(obj): return hashlib.sha256(stable(obj).encode()).hexdigest()
def actor(c, auth):
    if not auth or not auth.startswith("Bearer "): fail(401,"Login required")
    token=auth[7:]
    if not token or len(token)>200: fail(401,"Invalid session")
    r=one(c,"SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1",(token_hash(token),now()))
    if not r: fail(401,"Session expired or invalid")
    return r
def operator(u):
    if u["role"]!="operator": fail(403,"Operator permission required")
def scope(c,u,p):
    t=u["tenant_id"]
    if not one(c,"SELECT 1 FROM grants WHERE user_id=? AND tenant_id=? AND property_id=?",(u["id"],t,p)): fail(403,"Property not authorized")
    return t,p
def audit(c,t,p,who,action,ref):
    c.execute("INSERT INTO audit VALUES (?,?,?,?,?,?,?)",(t,p,uid(),who,action,ref,now()))
def conv(c,s,id):
    r=one(c,"SELECT * FROM conversations WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
    if not r: fail(404,"Conversation not found")
    return r
def lead(c,s,id):
    r=one(c,"SELECT * FROM leads WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
    if not r: fail(404,"Lead not found")
    return r
def command(c,s,id):
    r=one(c,"SELECT * FROM commands WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
    if not r: fail(404,"Command not found")
    return r
def add_message(c,s,id,author,text,direction):
    mid=uid()
    c.execute("INSERT INTO messages VALUES (?,?,?,?,?,?,?,?)",(*s,mid,id,direction,author,text,now()))
    c.execute("UPDATE conversations SET updated_at=? WHERE tenant_id=? AND property_id=? AND id=?",(now(),*s,id))
    return mid

def mapped(c,u,account):
    t=u["tenant_id"]
    a=one(c,"SELECT * FROM accounts WHERE tenant_id=? AND id=?",(t,account))
    if not a: fail(404,"Unknown account")
    ps=[r["property_id"] for r in c.execute("SELECT property_id FROM account_properties WHERE tenant_id=? AND account_id=? ORDER BY property_id",(t,account))]
    if not ps: fail(409,"Account unmapped")
    for p in ps: scope(c,u,p)
    return a,ps

def route_event(c,u,p,data):
    s=scope(c,u,p)
    t=s[0]
    a=data["account_id"]
    if not one(c,"SELECT 1 FROM account_properties WHERE tenant_id=? AND account_id=? AND property_id=?",(t,a,p)): fail(403,"Account not mapped to property")
    customer=one(c,"SELECT id FROM customers WHERE tenant_id=? AND property_id=? AND account_id=? AND contact_ref=?",(*s,a,data["contact_ref"]))
    cust=customer["id"] if customer else uid()
    if not customer: c.execute("INSERT INTO customers VALUES (?,?,?,?,?,?)",(*s,cust,a,data["contact_ref"],data["label"]))
    v=one(c,"SELECT * FROM conversations WHERE tenant_id=? AND property_id=? AND account_id=? AND thread_ref=?",(*s,a,data["thread_ref"]))
    existing=one(c,"SELECT property_id FROM conversations WHERE tenant_id=? AND account_id=? AND thread_ref=? AND property_id<>?",(t,a,data["thread_ref"],p))
    if existing: fail(409,"Source thread already routed elsewhere")
    cid=v["id"] if v else uid()
    if v and v["customer_id"]!=cust: fail(409,"Thread identity conflict")
    if not v:
        c.execute("INSERT INTO conversations VALUES (?,?,?,?,?,?, 'ai',1,?)",(*s,cid,a,data["thread_ref"],cust,now()))
        c.execute("INSERT INTO leads VALUES (?,?,?,?, 'new',?,?)",(*s,uid(),cid,data.get("campaign_ref"),now()))
    add_message(c,s,cid,"guest",data["body"],"in")
    c.execute("UPDATE intake_events SET status='processed',property_id=?,conversation_id=? WHERE tenant_id=? AND account_id=? AND event_ref=?",(p,cid,t,a,data["event_ref"]))
    audit(c,*s,u["id"],"inbound_simulated",cid)
    return {"status":"processed","property_id":p,"conversation_id":cid}

def enqueue(c,s,kind,who,cid,key,payload,version,status):
    fingerprint=digest([kind,who,cid,payload,version])
    old=one(c,"SELECT * FROM commands WHERE tenant_id=? AND property_id=? AND request_key=?",(*s,key))
    if old:
        if old["digest"]!=fingerprint: fail(409,"Idempotency conflict")
        return dict(old)
    id=uid()
    c.execute("INSERT INTO commands (tenant_id,property_id,id,kind,actor,conversation_id,request_key,digest,body,expected_version,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",(*s,id,kind,who,cid,key,fingerprint,stable(payload),version,status,now()))
    audit(c,*s,who,"command_"+status,id)
    return dict(command(c,s,id))

def create_app(path, password=None):
    db=Database(path)
    db.initialize(password)
    api=FastAPI(title="CHUDUDI local sandbox",version="0.1",docs_url="/docs")
    api.state.db=db
    @api.get("/sandbox")
    def sandbox(): return FileResponse(Path(__file__).parent/"static/index.html")
    @api.get("/health")
    def health():
        with db.tx() as c: c.execute("SELECT 1")
        return {"status":"ok","mode":"synthetic","external_connections":False}
    @api.post("/api/login")
    def login(data: Login):
        with db.tx() as c:
            u=one(c,"SELECT * FROM users WHERE id=? AND active=1",(data.username,))
            if not u or not verify_password(data.password,u["password_hash"]): fail(401,"Invalid login")
            token=secrets.token_urlsafe(32)
            c.execute("DELETE FROM sessions WHERE expires_at<=?",(now(),))
            c.execute("INSERT INTO sessions VALUES (?,?,?)",(token_hash(token),u["id"],now()+8*3600))
            return {"token":token}
    @api.post("/api/logout")
    def logout(authorization: str|None=Header(None)):
        with db.tx() as c:
            actor(c,authorization)
            c.execute("DELETE FROM sessions WHERE token_hash=?",(token_hash(authorization[7:]),))
            return {"ok":True}
    @api.get("/api/me")
    def me(authorization: str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization)
            return {"user":u["id"],"role":u["role"],"properties":rows(c,"SELECT p.id,p.name FROM grants g JOIN properties p ON (p.tenant_id,p.id)=(g.tenant_id,g.property_id) WHERE g.user_id=? AND g.tenant_id=? ORDER BY p.id",(u["id"],u["tenant_id"]))}
    @api.get("/api/accounts")
    def accounts(authorization: str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization); operator(u)
            permitted={r["property_id"] for r in c.execute("SELECT property_id FROM grants WHERE user_id=? AND tenant_id=?",(u["id"],u["tenant_id"]))}
            out=[]
            for a in rows(c,"SELECT id,channel,label FROM accounts WHERE tenant_id=? ORDER BY id",(u["tenant_id"],)):
                ps={r["property_id"] for r in c.execute("SELECT property_id FROM account_properties WHERE tenant_id=? AND account_id=?",(u["tenant_id"],a["id"]))}
                if ps and ps<=permitted: out.append({**a,"properties":sorted(ps)})
            return out
    @api.post("/api/intake")
    def intake(data:Intake, authorization: str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);operator(u)
            t=u["tenant_id"];a,ps=mapped(c,u,data.account_id)
            # Only simulated new inquiries. Existing OTA history import is a separate integration gate.
            if a["channel"]=="ota": fail(409,"OTA import is not implemented in the pilot")
            d=data.model_dump();fp=digest(d)
            old=one(c,"SELECT * FROM intake_events WHERE tenant_id=? AND account_id=? AND event_ref=?",(t,data.account_id,data.event_ref))
            if old:
                if old["digest"]!=fp: fail(409,"Event replay conflict")
                return {"status":old["status"],"property_id":old["property_id"],"conversation_id":old["conversation_id"],"duplicate":True}
            c.execute("INSERT INTO intake_events (tenant_id,account_id,event_ref,digest,payload,status) VALUES (?,?,?,?,?, 'routing')",(t,data.account_id,data.event_ref,fp,stable(d)))
            # Existing verified route wins, else one account mapping, else restricted routing.
            prior=rows(c,"SELECT property_id FROM conversations WHERE tenant_id=? AND account_id=? AND thread_ref=?",(t,data.account_id,data.thread_ref))
            if len(prior)==1: return route_event(c,u,prior[0]["property_id"],d)
            if len(prior)>1: fail(409,"Ambiguous stored thread route")
            if len(ps)==1: return route_event(c,u,ps[0],d)
            return {"status":"routing","property_id":None,"conversation_id":None}
    @api.get("/api/routing")
    def routing(authorization: str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);operator(u)
            out=[]
            for r in rows(c,"SELECT account_id,event_ref,payload FROM intake_events WHERE tenant_id=? AND status='routing'",(u["tenant_id"],)):
                try: _,ps=mapped(c,u,r["account_id"])
                except HTTPException: continue
                d=json.loads(r["payload"]);out.append({"account_id":r["account_id"],"event_ref":r["event_ref"],"label":d["label"],"message":d["body"],"properties":ps})
            return out
    @api.post("/api/routing/{account}/{event}")
    def resolve(account:str,event:str,data:Routing,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);operator(u);_,ps=mapped(c,u,account)
            if data.property_id not in ps: fail(403,"Invalid route")
            r=one(c,"SELECT * FROM intake_events WHERE tenant_id=? AND account_id=? AND event_ref=?",(u["tenant_id"],account,event))
            if not r: fail(404,"Routing case not found")
            if r["status"]=="processed":
                if r["property_id"]!=data.property_id: fail(409,"Already routed")
                return {"status":"processed","property_id":r["property_id"],"conversation_id":r["conversation_id"]}
            return route_event(c,u,data.property_id,json.loads(r["payload"]))
    @api.get("/api/p/{p}/dashboard")
    def dashboard(p:str,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p)
            vs=rows(c,"""SELECT v.id,v.assignment,v.version,v.updated_at,a.channel,cu.label,l.id lead_id,l.stage,l.campaign_ref,r.id reservation_id,r.amount_vnd
              FROM conversations v JOIN customers cu ON (cu.tenant_id,cu.property_id,cu.id)=(v.tenant_id,v.property_id,v.customer_id)
              JOIN accounts a ON (a.tenant_id,a.id)=(v.tenant_id,v.account_id)
              LEFT JOIN leads l ON (l.tenant_id,l.property_id,l.conversation_id)=(v.tenant_id,v.property_id,v.id)
              LEFT JOIN mock_reservations r ON (r.tenant_id,r.property_id,r.lead_id)=(l.tenant_id,l.property_id,l.id) AND r.status='confirmed'
              WHERE v.tenant_id=? AND v.property_id=? ORDER BY v.updated_at DESC,v.id""",s)
            b=dict(one(c,"SELECT limit_units,used_units FROM budget_pools WHERE tenant_id=? AND property_id=?",s))
            campaigns=rows(c,"SELECT id,channel,label,status,budget_vnd,spend_vnd,leads FROM campaigns WHERE tenant_id=? AND property_id=? ORDER BY id",s) if u["role"]=="operator" else []
            return {"conversations":vs,"budget":b,"campaigns":campaigns,"runs":rows(c,"SELECT id,conversation_id,agent_version,units,status,created_at FROM ai_runs WHERE tenant_id=? AND property_id=? ORDER BY created_at DESC LIMIT 25",s),"audit":rows(c,"SELECT actor,action,ref,created_at FROM audit WHERE tenant_id=? AND property_id=? ORDER BY rowid DESC LIMIT 25",s) if u["role"]=="operator" else []}
    @api.get("/api/p/{p}/conversations/{id}")
    def detail(p:str,id:str,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);v=conv(c,s,id)
            l=one(c,"SELECT * FROM leads WHERE tenant_id=? AND property_id=? AND conversation_id=?",(*s,id))
            qs=rows(c,"SELECT id,arrival,nights,amount_vnd,expires_at FROM quotes WHERE tenant_id=? AND property_id=? AND lead_id=? ORDER BY rowid DESC",(*s,l["id"])) if l else []
            return {"conversation":dict(v),"lead":dict(l) if l else None,"quotes":qs,"messages":rows(c,"SELECT direction,author,body,created_at FROM messages WHERE tenant_id=? AND property_id=? AND conversation_id=? ORDER BY rowid",(*s,id)),"commands":rows(c,"SELECT id,kind,actor,status,result_ref,body,expected_version FROM commands WHERE tenant_id=? AND property_id=? AND conversation_id=? ORDER BY rowid DESC",(*s,id))}
    @api.post("/api/p/{p}/conversations/{id}/assignment")
    def assignment(p:str,id:str,data:Assignment,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);v=conv(c,s,id)
            if v["version"]!=data.expected_version: fail(409,"Stale assignment")
            if data.mode==v["assignment"]: return {"version":v["version"],"mode":v["assignment"]}
            c.execute("UPDATE conversations SET assignment=?,version=version+1 WHERE tenant_id=? AND property_id=? AND id=?",(data.mode,*s,id))
            c.execute("UPDATE commands SET status='stale' WHERE tenant_id=? AND property_id=? AND conversation_id=? AND status IN ('queued','approval','approved')",(*s,id))
            c.execute("UPDATE leads SET stage='quoted' WHERE tenant_id=? AND property_id=? AND conversation_id=? AND stage='booking_pending'",(*s,id))
            audit(c,*s,u["id"],"assignment_"+data.mode,id)
            return {"version":v["version"]+1,"mode":data.mode}
    @api.post("/api/p/{p}/conversations/{id}/reply")
    def reply(p:str,id:str,data:Reply,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);v=conv(c,s,id)
            if v["assignment"]!="human" or v["version"]!=data.expected_version: fail(409,"Take over conversation first")
            return enqueue(c,s,"reply",u["id"],id,data.request_key,{"text":data.text},v["version"],"queued")
    @api.post("/api/p/{p}/conversations/{id}/run")
    def run(p:str,id:str,data:Key,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);v=conv(c,s,id)
            old=one(c,"SELECT * FROM ai_runs WHERE tenant_id=? AND property_id=? AND request_key=?",(*s,data.request_key))
            if old:
                if old["conversation_id"]!=id: fail(409,"Run key conflict")
                return dict(old)
            if v["assignment"]!="ai": fail(409,"Human has control")
            inbound=one(c,"SELECT id,direction FROM messages WHERE tenant_id=? AND property_id=? AND conversation_id=? ORDER BY rowid DESC LIMIT 1",(*s,id))
            if not inbound or inbound["direction"]!="in": fail(409,"No unanswered inbound message")
            if one(c,"SELECT 1 FROM ai_runs WHERE tenant_id=? AND property_id=? AND inbound_message_id=?",(*s,inbound["id"])): fail(409,"Inbound already processed by AI; review or wait for next message")
            if one(c,"SELECT 1 FROM commands WHERE tenant_id=? AND property_id=? AND conversation_id=? AND kind='reply' AND status='queued'",(*s,id)): fail(409,"Reply already queued")
            if c.execute("UPDATE budget_pools SET used_units=used_units+1 WHERE tenant_id=? AND property_id=? AND used_units+1<=limit_units",s).rowcount!=1: fail(409,"Demo AI budget exhausted")
            # Deterministic clearly labeled mock agent. No model/vendor execution.
            text="Xin chào! Anh/chị cho em xin ngày nhận phòng, số đêm và số lượng khách để kiểm tra báo giá nhé. (Phản hồi mô phỏng)"
            cmd=enqueue(c,s,"reply","ai",id,"ai:"+data.request_key,{"text":text},v["version"],"queued")
            rid=uid()
            c.execute("INSERT INTO ai_runs VALUES (?,?,?,?,?,?,?,?,1,'intent_created',?)",(*s,rid,id,inbound["id"],data.request_key,cmd["id"],"reception.mock@1",now()))
            audit(c,*s,"ai","mock_run",rid)
            return dict(one(c,"SELECT * FROM ai_runs WHERE tenant_id=? AND property_id=? AND id=?",(*s,rid)))
    @api.post("/api/p/{p}/leads/{id}/quote")
    def quote(p:str,id:str,data:Quote,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);l=lead(c,s,id)
            if l["stage"] in ("converted","booking_pending","lost"): fail(409,"Lead closed or booking pending")
            if data.arrival<date.today(): fail(422,"Arrival must not be in the past")
            q=uid()
            c.execute("INSERT INTO quotes VALUES (?,?,?,?,?,?,?,?)",(*s,q,id,950000*data.nights,now()+900,data.arrival.isoformat(),data.nights))
            c.execute("UPDATE leads SET stage='quoted' WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
            audit(c,*s,u["id"],"mock_quote",q)
            return {"id":q,"amount_vnd":950000*data.nights,"expires_at":now()+900,"mode":"mock"}
    @api.post("/api/p/{p}/leads/{id}/booking")
    def booking(p:str,id:str,data:Booking,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);l=lead(c,s,id);v=conv(c,s,l["conversation_id"])
            payload={"lead_id":id,"quote_id":data.quote_id,"confirmed":True}
            old=one(c,"SELECT * FROM commands WHERE tenant_id=? AND property_id=? AND request_key=?",(*s,data.request_key))
            if old:
                if old["actor"]!=u["id"] or old["kind"]!="booking" or old["body"]!=stable(payload): fail(409,"Idempotency conflict")
                return dict(old)
            if l["stage"]!="quoted": fail(409,"Lead must have a current quote")
            q=one(c,"SELECT * FROM quotes WHERE tenant_id=? AND property_id=? AND lead_id=? AND id=?",(*s,id,data.quote_id))
            if not q or q["expires_at"]<=now(): fail(409,"Quote missing or expired")
            cmd=enqueue(c,s,"booking",u["id"],v["id"],data.request_key,payload,v["version"],"approval")
            c.execute("UPDATE leads SET stage='booking_pending' WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
            return cmd
    @api.post("/api/p/{p}/commands/{id}/approve")
    def approve(p:str,id:str,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);operator(u);s=scope(c,u,p);cmd=command(c,s,id)
            if cmd["kind"]!="booking" or cmd["status"]!="approval": fail(409,"No pending approval")
            # Exact immutable command row, approval fixed to this id/digest, 15-minute freshness.
            c.execute("UPDATE commands SET status='approved',approval_by=?,approval_at=? WHERE tenant_id=? AND property_id=? AND id=?",(u["id"],now(),*s,id))
            audit(c,*s,u["id"],"booking_approved",id)
            return {"status":"approved"}
    @api.post("/api/p/{p}/commands/{id}/dispatch")
    def dispatch(p:str,id:str,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);s=scope(c,u,p);cmd=command(c,s,id)
            if cmd["status"]=="completed": return {"status":"completed","result_ref":cmd["result_ref"]}
            v=conv(c,s,cmd["conversation_id"]);payload=json.loads(cmd["body"])
            if cmd["kind"]=="booking": operator(u)
            if cmd["kind"]=="reply" and cmd["actor"] not in ("ai",u["id"]) and u["role"]!="operator": fail(403,"Command actor mismatch")
            if cmd["status"] not in ("queued","approved"): fail(409,"Command not dispatchable")
            stale=v["version"]!=cmd["expected_version"]
            if cmd["kind"]=="reply":
                stale=stale or (v["assignment"]!=("ai" if cmd["actor"]=="ai" else "human"))
                if not stale: result=add_message(c,s,v["id"],cmd["actor"],payload["text"],"out")
            else:
                l=lead(c,s,payload["lead_id"])
                q=one(c,"SELECT * FROM quotes WHERE tenant_id=? AND property_id=? AND lead_id=? AND id=?",(*s,l["id"],payload["quote_id"]))
                stale=stale or cmd["status"]!="approved" or not cmd["approval_at"] or cmd["approval_at"]+900<=now() or not q or q["expires_at"]<=now() or l["stage"]!="booking_pending"
                if not stale:
                    result="MOCK-"+uid()[:12]
                    c.execute("INSERT INTO mock_reservations VALUES (?,?,?,?,?,?,?, 'confirmed')",(*s,result,l["id"],q["id"],id,q["amount_vnd"]))
                    c.execute("UPDATE leads SET stage='converted' WHERE tenant_id=? AND property_id=? AND id=?",(*s,l["id"]))
                elif l["stage"]=="booking_pending":
                    c.execute("UPDATE leads SET stage='quoted' WHERE tenant_id=? AND property_id=? AND id=?",(*s,l["id"]))
            if stale:
                c.execute("UPDATE commands SET status='stale' WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
                audit(c,*s,u["id"],"dispatch_stale",id)
                return {"status":"stale","result_ref":None}
            c.execute("UPDATE commands SET status='completed',result_ref=? WHERE tenant_id=? AND property_id=? AND id=?",(result,*s,id))
            audit(c,*s,u["id"],"mock_dispatch_completed",id)
            return {"status":"completed","result_ref":result}
    @api.post("/api/p/{p}/campaigns/{id}/action")
    def campaign(p:str,id:str,data:CampaignAction,authorization:str|None=Header(None)):
        with db.tx() as c:
            u=actor(c,authorization);operator(u);s=scope(c,u,p)
            r=one(c,"SELECT * FROM campaigns WHERE tenant_id=? AND property_id=? AND id=?",(*s,id))
            if not r: fail(404,"Campaign not found")
            # Static mock optimizer: pause above 300k VND/lead, never change budget or real ads.
            status=r["status"]
            if data.action=="pause": status="paused"
            elif data.action=="resume":
                if r["spend_vnd"]>=r["budget_vnd"]: fail(409,"Budget exhausted")
                status="active"
            elif r["spend_vnd"]>300000*max(r["leads"],1): status="paused"
            c.execute("UPDATE campaigns SET status=? WHERE tenant_id=? AND property_id=? AND id=?",(status,*s,id))
            audit(c,*s,u["id"],"mock_campaign_"+data.action,id)
            return {"status":status,"mode":"mock"}
    # Client Management interface (invented data, no API calls). Mounted last so it never shadows an API route.
    api.mount("/",StaticFiles(directory=Path(__file__).parents[1]/"modules/client_delivery/client_management/web",html=True))
    return api
