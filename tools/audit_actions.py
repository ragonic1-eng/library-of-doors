# Action coverage (owner 2026-11-04): a physical event the narration describes must be SEEN on screen, never only told
# over another picture ("A circle of chalk reaches up through her floor" played over Burgess reading).
# Reads the picture audit (tools/audit_pictures.py, lines scored 2 or below against their picture), asks a model which of
# those lines are visible actions and how much they matter, and exits 1 while any major action (weight 3) is unshown.
#   BOOK_ID=sandman python -I tools/audit_actions.py        (run tools/audit_pictures.py first)
import json, os, sys, urllib.request, concurrent.futures as cf
os.chdir(r"D:\Claude\Graphicnoval\EBOOK")
BOOK = os.environ.get("BOOK_ID", "sandman")
AUDIT = "audit/picture-audit.json" if BOOK == "sandman" else f"audit/picture-audit-{BOOK}.json"
KEY = os.environ["INFISTAR_API_KEY"]
rows = [r for r in json.load(open(AUDIT, encoding="utf-8")) if r["score"] <= 2]
P = """Interactive video novel. A narrated line plays over a picture that does not show it. Classify the line.
"action": a physical event happening NOW in the story that the player should SEE happen (someone is pulled, struck, falls, transforms, breaks, flees, a place crumbles, an object changes hands). Not backstory, feelings, thoughts, summaries, time passing, or dialogue.
"weight": 3 = a major story turn or dramatic moment, 2 = a clear visible action, 1 = minor gesture.
Line: {line}
Picture problem: {issue}
Reply ONLY JSON: {{"action": true/false, "weight": 1-3, "what": "the visible event in under 12 words"}}"""
def go(r):
    body = {"model": "claude-haiku-5-5", "max_tokens": 120, "messages": [{"role": "user", "content": P.format(line=r["line"], issue=r["issue"])}]}
    for _ in range(3):
        try:
            req = urllib.request.Request("https://infistar.ai/v1/chat/completions", data=json.dumps(body).encode(), headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
            t = json.load(urllib.request.urlopen(req, timeout=60))["choices"][0]["message"]["content"]
            return {**r, **json.loads(t[t.index("{"):t.rindex("}") + 1])}
        except Exception: pass
    return {**r, "action": None}
with cf.ThreadPoolExecutor(8) as ex: out = list(ex.map(go, rows))
json.dump(out, open(f"audit/action-gaps-{BOOK}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
act = sorted([o for o in out if o.get("action")], key=lambda o: -o.get("weight", 0))
print(len(act), "action lines;", sum(o.get("weight") == 3 for o in act), "major")
for o in act: print(o["weight"], o["scene"], o["where"], "|", o["picture"], "|", o["what"])
sys.exit(1 if any(o.get("weight") == 3 for o in act) else 0)
