"""Real-tap walk for Rummy, money and the rule lists. Same engine, size and tap rule as tap.py."""
import os
# tap.py runs on import, so only its helpers are taken: everything above its walk.
__file__ = os.path.abspath(__file__)
exec(open(os.path.join(os.path.dirname(__file__), 'tap.py')).read().split('with sync_playwright()')[0])

def names(p, ns):
    for n in ns:
        b = p.get_by_role("textbox", name="Add a player's name"); tap(p, b, "name box"); p.keyboard.type(n); p.keyboard.press("Enter"); p.wait_for_timeout(200)

def overflow(p, where):
    w = p.evaluate("document.scrollingElement.scrollWidth - innerWidth")
    if w > 1: fail(where + ": %dpx wider than the screen" % w)
    if not p.locator('.ksheet').count(): covered_controls(p, where)   # a sheet covers the page on purpose

def B(p, name, exact=False): return p.get_by_role("button", name=name, exact=exact)
def want(p, text, where):
    if not p.get_by_text(text).first.is_visible(): fail(where + ": no " + repr(text))

def store(p): return p.evaluate("[localStorage.getItem('mayi:v1'), localStorage.getItem('mayi:apart:v1'), Object.keys(localStorage)]")

def new(br, **k):
    c = br.new_context(viewport={"width": k.get("w", 390), "height": k.get("h", 664)}, has_touch=True, device_scale_factor=2)
    p = c.new_page(); phone_text(p); p.on("pageerror", lambda e: fail("page error: " + str(e)))
    p.on("console", lambda m: fail("console: " + m.text) if m.type == "error" and "Failed to load" not in m.text else None)
    p.goto(URL); p.wait_for_timeout(2500); return p

def demo(p, k):
    tap(p, B(p, "Learn", exact=True), "Learn"); p.wait_for_timeout(400)
    tap(p, p.locator(".rm-which2 button", has_text=k), k); tap(p, B(p, "See a " + k + " demo"), "demo")

def count(p, keys, done="Done"):
    for k in keys: tap(p, p.get_by_role("button", name="Add " + k + ","), "key " + k)

def typed(p, pile, n):
    if pile and p.locator(".rm-hand .kseg").count(): tap(p, p.locator(".rm-hand .kseg button", has_text=pile), pile)
    p.locator("#rmTyped").fill(str(n)); p.wait_for_timeout(150)

def foot(p): tap(p, p.locator(".rm-hand .lb-padfoot .kb"), "pad button")

def play(p, out, scores, n):
    """scores: list of (laid, left) in row order."""
    tap(p, p.locator(".ph-dock .kb").last, "score round"); p.wait_for_timeout(300)
    tap(p, B(p, out + " went out"), "out"); tap(p, p.locator(".rm-sc").first, "first score")
    for i in range(n):
        who = p.locator(".rm-hand h2, .rm-hand .ttl, .rm-hand h1").first.inner_text().replace("'s cards", "").replace("’s cards", "")
        laid, left = scores[who]; typed(p, "Laid", laid); foot(p)
        if who != out: typed(p, "Left", left); foot(p)
    p.wait_for_timeout(200)

with sync_playwright() as pw:
    br = pw.webkit.launch()
    print("picker and demos")
    p = new(br); shot(p, "r01-first"); overflow(p, "first run")
    for k in ("Rummy", "May I?"):
        demo(p, k); p.wait_for_timeout(600); shot(p, "r02-demo-" + ("rummy" if k == "Rummy" else "mayi")); overflow(p, k + " demo")
        tap(p, p.locator(".ph-dock .kb").last, "score"); p.wait_for_timeout(400); shot(p, "r03-demo-pad-" + k[:3]); p.keyboard.press("Escape"); p.wait_for_timeout(300)
        tap(p, p.locator(".rm-demo .link"), "leave demo"); p.wait_for_timeout(400)
        a, b, _ = store(p)
        if "demo-game" in (a or "") + (b or ""): fail("demo reached the saved data")
        want(p, "See a " + k + " demo", "leaving a demo returns to its game on Learn")
    tap(p, B(p, "Play", exact=True), "Play"); p.wait_for_timeout(400)
    if p.get_by_text("demo").count(): fail("a demo link is back on the start page")
    print("new Rummy table with money")
    tap(p, p.get_by_role("radio", name="Rummy"), "Rummy"); names(p, ["Ana", "Ben", "Cy"]); shot(p, "r04-first-rummy"); overflow(p, "first run Rummy")
    tap(p, B(p, "House rules"), "rules"); shot(p, "r05-rules"); overflow(p, "Rummy rules")
    tap(p, B(p, "More rules"), "more"); p.wait_for_timeout(200); p.screenshot(path=os.path.join(SHOTS, "r06-more.png"), full_page=True)
    tap(p, p.get_by_role("radio", name="Hands count against you"), "hands"); 
    if p.get_by_text("Must go out to win").count(): fail("must go out still shown when lowest wins")
    tap(p, p.get_by_role("radio", name="Laid down, less your hand"), "minus")
    if p.locator(".ksheet").count(): fail("House rules opened a sheet")
    tap(p, B(p, "House rules"), "fold rules"); p.wait_for_timeout(300)
    tap(p, p.get_by_role("switch", name="Money in"), "switch"); shot(p, "r07-money"); overflow(p, "money")
    amt = p.get_by_role("textbox", name="Each player puts in"); amt.fill("")
    if not p.locator(".ph-dock .kb").first.is_disabled(): fail("can deal with no amount")
    amt.fill("100")
    for n in ("Ana", "Ben"): tap(p, B(p, n + " has paid"), n)
    want(p, "$200", "pot"); shot(p, "r08-money-paid"); p.screenshot(path=os.path.join(SHOTS, "r08-full.png"), full_page=True)
    shot(p, "r09-ready"); tap(p, p.locator(".ph-dock .kb").first, "deal"); p.wait_for_timeout(900); shot(p, "r10-round"); overflow(p, "round")
    want(p, "First to 3,000", "round"); want(p, "in the pot", "round")
    tap(p, B(p, "Game menu"), "menu"); sw = p.get_by_role("switch", name="Money in")
    tap(p, sw, "menu switch off"); p.wait_for_timeout(200); tap(p, sw, "menu switch on"); shot(p, "r10b-menu-money"); want(p, "$200", "menu switch keeps who paid"); p.keyboard.press("Escape"); p.wait_for_timeout(400)
    print("a round by card keys")
    tap(p, p.locator(".ph-dock .kb").last, "score"); shot(p, "r11-pad"); overflow(p, "pad")
    tap(p, B(p, "Ana went out"), "Ana out"); tap(p, p.locator(".rm-row", has_text="Ana").locator(".rm-sc"), "count Ana"); shot(p, "r12-hand"); overflow(p, "hand")
    count(p, ["5", "5", "2", "Ace"]); shot(p, "r13-hand-in"); want(p, "1,220", "Ana's hand"); foot(p)
    for _ in range(2):
        count(p, ["3"]); foot(p); count(p, ["Joker"]); foot(p)
    shot(p, "r14-pad-done"); want(p, "Ready to save", "pad"); tap(p, B(p, "Save hand 1"), "save"); p.wait_for_timeout(600)
    want(p, "1,220", "standings"); want(p, "250", "standings"); shot(p, "r15-round2"); overflow(p, "round 2")
    print("undo, reload mid-round, draft kept")
    tap(p, B(p, "Undo hand 1"), "undo"); want(p, "Keep scoring", "undo"); tap(p, p.locator(".ph-dock .kb").last, "keep"); tap(p, B(p, "Save hand 1"), "save again"); p.wait_for_timeout(500)
    tap(p, p.locator(".ph-dock .kb").last, "score 2"); tap(p, B(p, "Ben went out"), "Ben out"); p.reload(); p.wait_for_timeout(2500)
    tap(p, p.locator(".ph-nav .ib").first, "back"); p.wait_for_timeout(400)
    if p.locator(".ktable").count(): tap(p, p.locator(".ph-nav .ib").first, "back to Play"); p.wait_for_timeout(500)
    shot(p, "r16-home"); overflow(p, "Play"); 
    if p.get_by_text("$200").count(): fail("money on the Play screen with Show money off")
    if not p.locator(".krummy").count(): tap(p, p.locator(".lc-hcard, .lc-live, .lc-now, .lc-table").first if p.locator(".lc-hcard, .lc-live, .lc-now, .lc-table").count() else p.get_by_role("button", name="Rummy").first, "live card"); p.wait_for_timeout(500)
    if p.locator(".ktable").count(): tap(p, B(p, "Resume hand 2"), "resume")
    print("menu")
    tap(p, B(p, "Game menu"), "menu"); shot(p, "r17-menu"); overflow(p, "menu")
    tap(p, B(p, "House rules"), "menu rules"); shot(p, "r17b-menu-rules"); tap(p, B(p, "House rules"), "fold rules"); tap(p, B(p, "Money in"), "menu money"); shot(p, "r18-locked")
    if p.get_by_role("textbox", name="Each player puts in").count(): fail("buy-in not locked after round 1")
    p.keyboard.press("Escape"); p.wait_for_timeout(400)
    print("to the win")
    tap(p, p.locator(".ph-dock .kb").last, "score 2")
    if p.locator(".ls-out[aria-pressed=true]").count() != 1: fail("draft lost over a reload")
    p.keyboard.press("Escape"); p.wait_for_timeout(400)
    tap(p, p.locator(".ph-dock .kb").last, "score 2"); tap(p, p.locator(".ls-out[aria-pressed=true]"), "undo out"); p.keyboard.press("Escape"); p.wait_for_timeout(300)
    play(p, "Ana", {"Ana": (1780, 0), "Ben": (100, 300), "Cy": (2750, 0)}, 3); shot(p, "r19-tie"); tap(p, B(p, "Save hand 2"), "save 2"); p.wait_for_timeout(700)
    want(p, "Level at the top", "tie"); shot(p, "r20-tie"); overflow(p, "tie round")
    play(p, "Ben", {"Ana": (300, 50), "Ben": (200, 0), "Cy": (90, 10)}, 3); tap(p, B(p, "Save hand 3"), "save 3"); p.wait_for_timeout(4500)
    shot(p, "r21-results"); want(p, "Ana", "results"); want(p, "Who pays whom", "results"); want(p, "Cy owes Ana $100", "results")
    p.screenshot(path=os.path.join(SHOTS, "r22-results-full.png"), full_page=True); overflow(p, "results")
    tap(p, p.locator(".rm-pays .qp").first, "settle"); want(p, "Settled ✓", "settle")
    a, b, ks = store(p)
    if '"rummy"' in (a or ""): fail("Rummy game stored in the old key: " + str(ks))
    if '"rummy"' not in (b or ""): fail("Rummy game missing from its own key")
    print("table page, rematch asks, stats, learn")
    tap(p, B(p, "Rematch") if B(p, "Rematch").count() else p.locator(".lb-rdock .kb").first, "rematch"); p.wait_for_timeout(600); shot(p, "r23-rematch")
    p.get_by_role("switch", name="Money in").scroll_into_view_if_needed(); want(p, "Who's paid", "rematch asks"); p.wait_for_timeout(300); shot(p, "r23b-rematch"); p.keyboard.press("Escape"); p.wait_for_timeout(400)
    if p.locator(".ph-nav .ib").count(): tap(p, p.locator(".ph-nav .ib").first, "back"); p.wait_for_timeout(500)
    shot(p, "r24-after"); overflow(p, "after results")
    for t in ("Learn", "Stats", "Play"):
        l = p.locator(".tabbar").get_by_role("button", name=t)
        if l.count(): tap(p, l, t); p.wait_for_timeout(500); shot(p, "r25-" + t); overflow(p, t)
    p.close()

    print("May I? with its own goals and money")
    p = new(br); names(p, ["Ana", "Ben"]); tap(p, B(p, "House rules"), "rules"); tap(p, B(p, "More rules"), "more")
    tap(p, B(p, "Our own"), "own goals"); p.wait_for_timeout(200); shot(p, "r30b-own")
    for _ in range(6): tap(p, p.get_by_role("button", name="Remove round 2"), "remove round")
    tap(p, B(p, "More sets in round 1"), "more sets"); shot(p, "r31-own"); overflow(p, "own goals")
    p.keyboard.press("Escape"); p.wait_for_timeout(500); tap(p, p.locator(".ph-dock .kb").first, "deal"); p.wait_for_timeout(900); shot(p, "r32-own-round"); want(p, "Round 1 of 1", "own goals"); overflow(p, "own round")
    tap(p, B(p, "How to play") if B(p, "How to play").count() else p.locator(".ph-nav .ib").nth(1), "guide"); p.wait_for_timeout(400); shot(p, "r33-own-guide"); p.keyboard.press("Escape"); p.wait_for_timeout(400)
    tap(p, p.locator(".ph-dock .kb").last, "score"); tap(p, p.locator(".ls-out").first, "out"); p.locator(".ls-in:visible").first.fill("30"); p.keyboard.press("Tab"); p.wait_for_timeout(300); shot(p, "r34")
    tap(p, p.locator(".ls-save"), "save"); p.wait_for_timeout(4500); shot(p, "r35-own-results"); overflow(p, "own results"); p.close()

    print("reopen, and changing who went out")
    p = new(br); demo(p, "Rummy"); tap(p, p.locator(".ph-dock .kb").last, "score"); tap(p, B(p, "Sam went out"), "Sam undone"); tap(p, B(p, "Alex went out"), "Alex out instead")
    if not p.locator(".ls-save").is_disabled(): fail("changing who went out left the first player's hand uncounted")
    tap(p, B(p, "Alex went out"), "Alex undone"); tap(p, B(p, "Sam went out"), "Sam out again"); tap(p, B(p, "Tap cards to count Sam"), "recount"); foot(p)
    if p.locator(".rm-hand").count(): foot(p)
    p.wait_for_timeout(400)
    if p.locator(".rm-hand").count(): p.keyboard.press("Escape"); p.wait_for_timeout(400)
    shot(p, "r38-swap"); p.close()

    print("small phone, tablet, desktop, looks")
    for w, h in ((320, 568), (820, 1180), (1280, 800)):
        p = new(br, w=w, h=h); shot(p, "r40-first-%d" % w); overflow(p, "first %d" % w); demo(p, "Rummy"); p.wait_for_timeout(600); shot(p, "r41-round-%d" % w); overflow(p, "round %d" % w)
        tap(p, p.locator(".ph-dock .kb").last, "score"); p.wait_for_timeout(300); shot(p, "r42-pad-%d" % w); overflow(p, "pad %d" % w); tap(p, p.locator(".rm-sc").first, "count"); p.wait_for_timeout(300); shot(p, "r43-hand-%d" % w); overflow(p, "hand %d" % w); p.close()
    print("scores typed in one go, until we stop, a long sheet")
    p = new(br); tap(p, p.get_by_role("radio", name="Rummy"), "Rummy"); names(p, ["Mum", "Sunday", "Dad"]); tap(p, B(p, "House rules"), "rules"); tap(p, p.get_by_role("radio", name="Until we stop"), "until we stop"); shot(p, "r50-ends")
    tap(p, p.locator(".ph-dock .kb").first, "deal"); p.wait_for_timeout(900)
    hands = [("Dad", -125, 315, 900), ("Mum", 495, -565, -855), ("Dad", 765, 1525, 805), ("Sunday", 545, 645, 460), ("Mum", 955, -265, 755), ("Sunday", -105, 1165, -675), ("Sunday", -120, 1440, -560), ("Dad", 265, 630, 475), ("Mum", 1315, 1320, 110)]
    for h, (won, *sc) in enumerate(hands):
        tap(p, p.locator(".ph-dock .kb").last, "score"); p.wait_for_timeout(250); tap(p, B(p, won + " went out"), "out")
        for n, v in zip(("Mum", "Sunday", "Dad"), sc):
            if v < 0: tap(p, B(p, n + "'s score is a minus"), "sign")
            p.get_by_role("textbox", name=n + "'s score").fill(str(abs(v)))
        if h == 1: shot(p, "r51-typed"); overflow(p, "typed"); p.keyboard.press("Escape"); p.wait_for_timeout(300); tap(p, p.locator(".ph-dock .kb").last, "keep"); p.wait_for_timeout(300)
        if h == 1 and p.get_by_role("textbox", name="Dad's score").input_value() != "855": fail("typed score lost on closing")
        tap(p, B(p, "Save hand %d" % (h + 1)), "save"); p.wait_for_timeout(500)
        if p.locator(".krpad").count(): fail("hand %d did not save" % (h + 1))
    want(p, "Mum won hand 9", "news"); want(p, "Sunday scored the most, 1,320. Sunday leads Mum by 2,220", "news"); shot(p, "r52-news"); overflow(p, "news")
    tap(p, B(p, "Game menu"), "menu"); tap(p, B(p, "Scores so far"), "scores"); p.wait_for_timeout(500); shot(p, "r53-sheet"); tap(p, B(p, "Fix hand 9"), "fix"); p.wait_for_timeout(500)
    if p.get_by_role("textbox", name="Dad's score").input_value() != "110": fail("fixing lost the typed score")
    p.get_by_role("textbox", name="Dad's score").fill("120"); shot(p, "r54-fix"); tap(p, B(p, "Save hand 9"), "save fix"); p.wait_for_timeout(500)
    tap(p, B(p, "Tap cards") if False else B(p, "Finish the game"), "finish"); p.wait_for_timeout(500); shot(p, "r55-finish"); tap(p, B(p, "Finish now", exact=True), "finish now"); p.wait_for_timeout(8000)
    shot(p, "r56-results"); overflow(p, "stop results"); p.screenshot(path=os.path.join(SHOTS, "r57-results-full.png"), full_page=True); p.close()
    br.close()
print("\n" + ("%d failed" % len(fails) if fails else "all good")); sys.exit(1 if fails else 0)
