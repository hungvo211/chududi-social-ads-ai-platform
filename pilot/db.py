from contextlib import contextmanager
from pathlib import Path
import hashlib
import hmac
import os
import secrets
import sqlite3
import time
import uuid

def now(): return int(time.time())
def uid(): return uuid.uuid4().hex
def token_hash(token): return hashlib.sha256(token.encode()).hexdigest()
def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    return salt + ":" + digest
def verify_password(password, stored):
    return hmac.compare_digest(password_hash(password, stored.split(":")[0]), stored)

class Database:
    def __init__(self, path):
        self.path = str(path)
    @contextmanager
    def tx(self):
        conn = sqlite3.connect(self.path, timeout=10)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        try:
            conn.execute("BEGIN IMMEDIATE")
            yield conn
            conn.commit()
        except BaseException:
            conn.rollback()
            raise
        finally:
            conn.close()
    def initialize(self, password=None):
        Path(self.path).parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.path)
        try:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.executescript((Path(__file__).parent / "migrations/001_demo.sql").read_text())
        finally: conn.close()
        with self.tx() as c:
            if c.execute("SELECT 1 FROM users LIMIT 1").fetchone(): return False
            if not password or len(password)<12: raise ValueError("Set a local demo password of at least 12 characters")
            c.executemany("INSERT INTO tenants VALUES (?,?)", [("demo","CHUDUDI Demo"),("other","Isolation Test")])
            c.executemany("INSERT INTO properties VALUES (?,?,?)", [("demo","hotel-a","An Nhiên Boutique"),("demo","hotel-b","Mây Resort"),("other","hotel-x","Other tenant")])
            for user,t,role,props in [("operator","demo","operator",["hotel-a","hotel-b"]),("reception","demo","reception",["hotel-a"]),("other","other","operator",["hotel-x"])]:
                c.execute("INSERT INTO users VALUES (?,?,?,?,1)",(user,t,role,password_hash(password)))
                for p in props: c.execute("INSERT INTO grants VALUES (?,?,?)",(user,t,p))
            for t,a,ch,label,props in [
                ("demo","fb-a","facebook","Facebook · An Nhiên",["hotel-a"]),
                ("demo","web-a","website","Website · An Nhiên",["hotel-a"]),
                ("demo","ota-a","ota","OTA · InnSync mock",["hotel-a"]),
                ("demo","fb-b","facebook","Facebook · Mây",["hotel-b"]),
                ("demo","fb-group","facebook","Facebook · Group",["hotel-a","hotel-b"]),
                ("other","fb-x","facebook","Other",["hotel-x"])]:
                c.execute("INSERT INTO accounts VALUES (?,?,?,?)",(t,a,ch,label))
                for p in props: c.execute("INSERT INTO account_properties VALUES (?,?,?)",(t,a,p))
            for t,p in [("demo","hotel-a"),("demo","hotel-b"),("other","hotel-x")]:
                c.execute("INSERT INTO budget_pools VALUES (?,?,50,0)",(t,p))
            c.executemany("INSERT INTO campaigns VALUES (?,?,?,?,?,?,?,?,?)",[
                ("demo","hotel-a","camp-1","facebook","Weekend escape","active",5000000,1700000,20),
                ("demo","hotel-a","camp-2","google","Summer search","active",4000000,2500000,5),
                ("demo","hotel-b","camp-3","facebook","Resort promotion","active",3000000,450000,6)])
            return True
