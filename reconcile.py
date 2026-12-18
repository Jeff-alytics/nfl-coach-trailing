"""Recheck completed games using nflverse after its nightly update."""
import csv, datetime as dt, gzip, io, json, pathlib, sys, urllib.request

def download(url):
    with urllib.request.urlopen(url,timeout=60) as r:
        return r.read()

def totals(plays):
    elapsed=away=home=away_trail=home_trail=0
    for q,remaining,a,h in plays:
        end=max(elapsed,(3600 if q<=4 else 4200)-remaining)
        seconds=end-elapsed
        if away<home: away_trail+=seconds
        if home<away: home_trail+=seconds
        elapsed,away,home=end,a,h
    return [elapsed,away_trail,home_trail,False],(away,home)

def reconcile(pbp,schedule,targets,feed):
    final={}
    for r in csv.DictReader(io.StringIO(schedule)):
        if r['game_id'] in targets and r['away_score'] and r['home_score']:
            final[r['game_id']]=(int(r['away_score']),int(r['home_score']))
    games={k:[] for k in final}
    desc={}
    with gzip.open(io.BytesIO(pbp),'rt',encoding='utf-8-sig') as f:
        reader=csv.reader(f)
        header=next(reader)
        i,period,clock,a,h,d=[header.index(k) for k in ('game_id','qtr','game_seconds_remaining','total_away_score','total_home_score','desc')]
        for r in reader:
            gid=r[i]
            if gid not in games:continue
            try:play=tuple(int(float(r[j])) for j in (period,clock,a,h))
            except ValueError:continue
            games[gid].append(play)
            desc[gid]=r[d].upper()
    for gid,plays in games.items():
        if not plays or 'END GAME' not in desc[gid]:continue
        vals,score=totals(plays)
        if not 3600<=vals[0]<=4200 or score!=final[gid]:continue
        key=targets[gid]
        old=feed.get(key,{})
        if old.get('source')=='nflverse' and old.get('values')==vals:continue
        feed[key]=dict(values=vals,source='nflverse',final=True,asOf=dt.datetime.now(dt.timezone.utc).isoformat())
        print('Reconciled',gid)

if __name__=='__main__':
    path=pathlib.Path('site/live.json')
    before=path.read_text()
    feed=json.loads(before)
    targets={f'2026_{w:02d}_{a}_{h}':key for day,w,a,h,ac,hc,key in json.loads(pathlib.Path('schedule.json').read_text()) if day<=str(dt.date.today())}
    if not targets:sys.exit()
    schedule=download('https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv').decode('utf-8-sig')
    pbp=download('https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2026.csv.gz')
    reconcile(pbp,schedule,targets,feed)
    if feed!=json.loads(before):path.write_text(json.dumps(feed,indent=2)+'\n')
