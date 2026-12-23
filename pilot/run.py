"""Start the local-only pilot. First run creates an isolated synthetic database."""
import argparse
import os
import secrets
from pathlib import Path
import uvicorn
from .app import create_app
from .db import Database

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--db",default=".local/chududi-demo.sqlite")
    parser.add_argument("--port",type=int,default=8765)
    args=parser.parse_args()
    pw=os.environ.get("CHUDUDI_DEMO_PASSWORD") or secrets.token_urlsafe(18)
    fresh=Database(args.db).initialize(pw)
    if fresh:
        print("Synthetic demo initialized. Usernames: operator / reception / other")
        print("Demo password (save locally; only printed on initialization):",pw, flush=True)
    else: print("Using existing demo database. Login with your original demo password.",flush=True)
    uvicorn.run(create_app(args.db),host="127.0.0.1",port=args.port,access_log=False)
if __name__=="__main__": main()
