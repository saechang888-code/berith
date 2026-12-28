# 베리트365 앱 자료 갱신 — 깃허브 액션이 날마다 돌린다 (사람이 돌려도 됨: python scripts/update.py)
# 1) 오늘의 베리트: 지금 운영 중인 berith365.com 의 '오늘' 쪽에서 영상 주소·본문 범위를 읽는다
# 2) 이주의 설교: 새암교회 유튜브(@seamvision)에서 가장 최근 '주일예배' 영상을 찾는다
import json, re, os, urllib.request, urllib.parse, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36',
      'Accept-Language': 'ko-KR,ko;q=0.9'}
KST = datetime.timezone(datetime.timedelta(hours=9))

def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode('utf-8', 'replace')

def oembed(vid):
    try:
        return json.loads(get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://youtu.be/' + vid)))['title']
    except Exception:
        return ''

def load(name, default):
    try:
        with open(os.path.join(DATA, name), encoding='utf-8') as f: return json.load(f)
    except Exception:
        return default

def save(name, obj):
    with open(os.path.join(DATA, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)

# 오늘의 말씀 = 베리트 묵상 범위: 책·장 번호는 제목의 범위 글자("요한계시록 15-16장")에서 읽어 낸다.
# berith365.com 의 book-id·bible-start·bible-end 가 비어 있거나 범위와 다른 날이 있어서, 범위를 기준으로 삼는다.
BOOKS = [(c, n, int(k)) for c, n, k in (x.split(' ') for x in
         'gen 창세기 50|exo 출애굽기 40|lev 레위기 27|num 민수기 36|deu 신명기 34|jos 여호수아 24|jdg 사사기 21|rut 룻기 4|1sa 사무엘상 31|2sa 사무엘하 24|1ki 열왕기상 22|2ki 열왕기하 25|1ch 역대상 29|2ch 역대하 36|ezr 에스라 10|neh 느헤미야 13|est 에스더 10|job 욥기 42|psa 시편 150|pro 잠언 31|ecc 전도서 12|sng 아가 8|isa 이사야 66|jer 예레미야 52|lam 예레미야애가 5|ezk 에스겔 48|dan 다니엘 12|hos 호세아 14|jol 요엘 3|amo 아모스 9|oba 오바댜 1|jnh 요나 4|mic 미가 7|nam 나훔 3|hab 하박국 3|zep 스바냐 3|hag 학개 2|zec 스가랴 14|mal 말라기 4|mat 마태복음 28|mrk 마가복음 16|luk 누가복음 24|jhn 요한복음 21|act 사도행전 28|rom 로마서 16|1co 고린도전서 16|2co 고린도후서 13|gal 갈라디아서 6|eph 에베소서 6|php 빌립보서 4|col 골로새서 4|1th 데살로니가전서 5|2th 데살로니가후서 3|1ti 디모데전서 6|2ti 디모데후서 4|tit 디도서 3|phm 빌레몬서 1|heb 히브리서 13|jas 야고보서 5|1pe 베드로전서 5|2pe 베드로후서 3|1jn 요한일서 5|2jn 요한이서 1|3jn 요한삼서 1|jud 유다서 1|rev 요한계시록 22'.split('|'))]
ABBR = '창 출 레 민 신 수 삿 룻 삼상 삼하 왕상 왕하 대상 대하 스 느 에 욥 시 잠 전 아 사 렘 애 겔 단 호 욜 암 옵 욘 미 나 합 습 학 슥 말 마 막 눅 요 행 롬 고전 고후 갈 엡 빌 골 살전 살후 딤전 딤후 딛 몬 히 약 벧전 벧후 요일 요이 요삼 유 계'.split(' ')

def find_book(name):
    name = re.sub(r'\s', '', name); bare = lambda x: re.sub(r'[서기]$', '', x)
    for b in BOOKS:
        if b[1] == name: return b
    if name in ABBR: return BOOKS[ABBR.index(name)]
    for b in BOOKS:
        if bare(b[1]) == bare(name): return b
    return None

def range_items(rng):
    """범위 글자 → [(책 코드, 장), …]. 읽어 내지 못하면 빈 목록."""
    items, book = [], None
    for part in re.split(r'[,·ㆍ]', rng or ''):
        m = re.match(r'^(.*?)\s*(?:(\d+)\s*(?:[-~–]\s*(\d+))?\s*(?:장|편)?)?$', part.strip())
        if not m: return []
        if m.group(1).strip(): book = find_book(m.group(1))
        if not book: return []
        a = int(m.group(2)) if m.group(2) else 1
        z = int(m.group(3)) if m.group(3) else (a if m.group(2) else book[2])
        if a < 1 or z < a or z > book[2]: return []
        items += [(book[0], c) for c in range(a, z + 1)]
    return items

def match_range(t):
    """책·시작 장·끝 장을 범위에 맞춘다 (여러 책이면 첫 책 기준)."""
    items = range_items(t.get('range'))
    if items:
        own = [c for b, c in items if b == items[0][0]]
        t['book'], t['start'], t['end'] = items[0][0].upper(), own[0], own[-1]
    return t

def today():
    h = get('https://berith365.com/berith/today')
    m = re.search(r'<div id="videoData"(.*?)>', h, re.S)
    if not m: return None
    a = dict(re.findall(r'data-([a-z-]+)="([^"]*)"', m.group(1)))
    vid = re.search(r'(?:youtu\.be/|v=)([A-Za-z0-9_-]{11})', a.get('video-url', ''))
    if not vid: return None
    vid = vid.group(1)
    title = oembed(vid)                       # 예: 11월 1일, 305일차(D-061) 사도행전 1-3장_베리트365
    t = re.match(r'\s*(\d+)월 (\d+)일, (\d+)일차\(D-(\d+)\) (.+?)_베리트365', title)
    return match_range({'date': datetime.datetime.now(KST).strftime('%Y-%m-%d'),
            'day': int(t.group(3)) if t else int(a.get('video-no') or 0),
            'dleft': int(t.group(4)) if t else None,
            'range': t.group(5) if t else '',
            'book': a.get('book-id', ''), 'start': int(a.get('bible-start') or 0), 'end': int(a.get('bible-end') or 0),
            'video': vid, 'title': title})

def sermon():
    h = get('https://www.youtube.com/@seamvision/videos')
    for vid in list(dict.fromkeys(re.findall(r'"videoId":"([A-Za-z0-9_-]{11})"', h)))[:20]:
        title = oembed(vid)                   # 예: 언약을 율법이 폐기치 못하리라 | 용인새암교회 26년 10월 25일 주일예배 | 이재선 목사
        p = [s.strip() for s in title.split('|')]
        if len(p) >= 2 and '주일예배' in p[1]:
            d = re.search(r'(\d+)년 (\d+)월 (\d+)일', p[1])
            return {'video': vid, 'title': p[0], 'when': f'{int(d.group(2))}월 {int(d.group(3))}일 주일예배' if d else p[1],
                    'preacher': p[2] if len(p) > 2 else ''}
    return None

if __name__ == '__main__':
    os.makedirs(DATA, exist_ok=True)
    t = today()
    if t and t['video']:
        save('today.json', t)
        hist = load('history.json', {})
        hist[t['date']] = {k: t[k] for k in ('day', 'range', 'book', 'start', 'end', 'video')}
        save('history.json', dict(sorted(hist.items())))
        plan = load('plan.json', {})   # 일정 달력의 '그날 영상'도 함께 채운다
        plan[t['date'][5:]] = {k: t[k] for k in ('day', 'range', 'video', 'book', 'start', 'end')}
        save('plan.json', dict(sorted(plan.items())))
        print('오늘:', t['title'])
    s = sermon()
    if s:
        save('sermon.json', s)
        print('설교:', s['title'], s['when'])
