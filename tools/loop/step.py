"""One astra pass, then exit (so the reviewer gets control back).
usage: step.py new <name>                       -> brief-<name>.md (+ common.md)
       step.py resume <name> <prompt.md> [img ...]  -> continues sids.json[name] with feedback and screenshots
Waits through usage limits and retries the same pass. Prints the session id and last message path."""
import subprocess, sys, re, json, time, datetime, os
D = os.path.dirname(os.path.abspath(__file__))
PROJ = '/Users/jasoncharwin/Personal Code Projects/cribinator3000/616-nyc'
CODEX = os.path.expanduser('~/.local/bin/codex')
LIMIT = re.compile(r"usage limit.*?try again at (?:(\w+ \d+)\w*, (\d{4}) )?(\d+):(\d+) (AM|PM)")
SF = f'{D}/sids.json'
sids = json.load(open(SF)) if os.path.exists(SF) else {}
mode, name = sys.argv[1], sys.argv[2]
EFF = ['-m', 'gpt-6.3-astra', '-c', 'model_reasoning_effort="high"']
if mode == 'new':
    open(f'{D}/{name}-brief.md', 'w').write(open(f'{D}/common.md').read() + '\n' + open(f'{D}/brief-{name}.md').read())
    stdin = f'{D}/{name}-brief.md'; imgs = []
    args = [CODEX, 'exec'] + EFF + ['-s', 'workspace-write', '--skip-git-repo-check', '-C', PROJ]
else:
    stdin = sys.argv[3]; imgs = sys.argv[4:]
    args = [CODEX, 'exec', 'resume', sids[name]] + EFF + ['-c', 'sandbox_mode="workspace-write"', '--skip-git-repo-check']
for i in imgs: args += ['-i', i]
args += ['-o', f'{D}/{name}-last.md', '-']
n = len([f for f in os.listdir(D) if f.startswith(f'{name}-pass')])
while True:
    lf = f'{D}/{name}-pass{n}.log'
    with open(stdin) as si, open(lf, 'w') as so:
        p = subprocess.run(args, stdin=si, stdout=so, stderr=subprocess.STDOUT, cwd=PROJ)
    out = open(lf, errors='replace').read()
    m = re.search(r'session id: ([0-9a-f-]{36})', out)
    if m: sids[name] = m.group(1); json.dump(sids, open(SF, 'w'), indent=1)
    lm = LIMIT.search(out)
    if not lm: break
    md, yr, hh, mm, ap = lm.groups()
    if md:
        t = datetime.datetime.strptime(f'{md} {yr} {hh}:{mm} {ap}', '%b %d %Y %I:%M %p') + datetime.timedelta(minutes=2)
    else:
        now = datetime.datetime.now(); h = int(hh) % 12 + (12 if ap == 'PM' else 0)
        t = now.replace(hour=h, minute=int(mm), second=0, microsecond=0)
        if t < now - datetime.timedelta(minutes=5): t += datetime.timedelta(days=1)
        t += datetime.timedelta(minutes=2)
    print('limit; waiting until', t, flush=True)
    if m:  # it got going before the limit: continue that session instead of restarting
        mode = 'resume'; open(f'{D}/{name}-cont.md', 'w').write('You were stopped by a usage limit. Continue your task from where you left off: re-read your files first (you may have been cut off mid-write), then finish. Same rules as before.')
        stdin = f'{D}/{name}-cont.md'
        args = [CODEX, 'exec', 'resume', sids[name]] + EFF + ['-c', 'sandbox_mode="workspace-write"', '--skip-git-repo-check', '-o', f'{D}/{name}-last.md', '-']
    while datetime.datetime.now() < t: time.sleep(30)
    n += 1
print('DONE', name, 'exit', p.returncode, 'sid', sids.get(name), 'log', lf, 'last', f'{D}/{name}-last.md')
