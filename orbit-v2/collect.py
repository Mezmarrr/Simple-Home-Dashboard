import json,time,os,io,re,urllib.request as net,datetime as dt,xml.etree.ElementTree as xml
from email.utils import parsedate_to_datetime
from pathlib import Path
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
import math
from urllib.parse import quote
from zoneinfo import ZoneInfo
dst=Path(os.environ["ORBIT_OUTPUT"])
dst.mkdir(exist_ok=True)
now=int(time.time())
zone=ZoneInfo(os.environ["ORBIT_ZONE"])
lat=float(os.environ["ORBIT_LAT"])
lon=float(os.environ["ORBIT_LON"])
if not (-85<lat<85 and -180<=lon<180): raise ValueError("Invalid region")
west=math.floor((lon+180)/360*128)
north=math.floor((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*64)
report=json.loads((dst/'report.json').read_text()) if (dst/'report.json').exists() else {}
def put(file,data):
 tmp=file.with_suffix('.part')
 tmp.write_bytes(data)
 tmp.chmod(0o644)
 tmp.replace(file)
def get(url):
 with net.urlopen(net.Request(url,headers={'User-Agent':'OrbitHome/2.3 (weather display)'}),timeout=9) as r:
  return r.read(3000000)
def load(url):return json.loads(get(url))
def tile(url):
 img=Image.open(io.BytesIO(get(url)))
 assert img.size==(512,512)
 return img.convert('RGBA')
def save(file,img):
 out=io.BytesIO()
 img.save(out,'PNG')
 put(file,out.getvalue())
def radar():
 meta=load('https://api.rainviewer.com/public/weather-maps.json')
 frames=[]
 for a in reversed(meta['radar']['past'][-13:]):
  t=int(a['time'])
  if not now-10800<t<=now+600 or not re.fullmatch('/v2/radar/[a-zA-Z0-9_-]+',a['path']):continue
  file=dst/f'r{t}.png'
  if not file.exists():
   try:
    img=tile(f"https://tilecache.rainviewer.com{a['path']}/512/7/{west}/{north}/2/1_1.png")
    save(file,img)
   except Exception as e:print('tile',type(e).__name__);continue
  frames.append(t)
 if frames:report['radar']={'west':west,'north':north,'zoomLevel':7,'updated':now,'frames':sorted(frames)}
 for old in dst.glob('r??????????.png'):
  if re.fullmatch(r'r[0-9]{10}[.]png',old.name) and old.stat().st_mtime<now-14400:old.unlink()
def forecast():
 url=f'https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&timezone={quote(zone.key,safe="")}&forecast_days=8&hourly=temperature_2m,cloud_cover,precipitation_probability,precipitation,weather_code,shortwave_radiation&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,weather_code'
 data=load(url)
 h=data['hourly'];d=data['daily']
 hours=[[t,h['temperature_2m'][i],h['precipitation_probability'][i],h['precipitation'][i],h['cloud_cover'][i],h['weather_code'][i],h['shortwave_radiation'][i]] for i,t in enumerate(h['time'])]
 days=[[t,d['temperature_2m_min'][i],d['temperature_2m_max'][i],d['precipitation_probability_max'][i],d['precipitation_sum'][i],d['weather_code'][i]] for i,t in enumerate(d['time'])]
 assert len(hours)>=48 and len(days)>=7
 report['forecast']={'updated':now,'hours':hours[:54],'days':days}
def warnings():
 code=os.getenv('ORBIT_WARNINGS','')
 if not re.fullmatch(r'[A-Za-z0-9_.-]+[.]xml',code):return
 feed=xml.fromstring(get('https://www.bom.gov.au/fwo/'+code)).find('channel')
 if feed is None:return
 issued=parsedate_to_datetime(feed.findtext('lastBuildDate') or '')
 if issued is None:return
 stamp=int(issued.timestamp())
 items=[]
 for item in feed.findall('item'):
  title=' '.join((item.findtext('title') or '').split())[:200]
  if re.search(r'no (current )?warnings',title,re.I):continue
  items.append(title)
 report['warnings']={'updated':now,'issued':stamp,'items':items}
def rain():
 code=os.getenv('ORBIT_RAIN','')
 if not re.fullmatch(r'[A-Za-z0-9_-]+/[A-Za-z0-9_.-]+[.]json',code):return
 rows=load('https://www.bom.gov.au/fwo/'+code)['observations']['data']
 daily=dict(report.get('rain',{}).get('history',[]))
 reading=None
 for a in rows:
  if a['name']!=os.getenv('ORBIT_STATION'):continue
  date=dt.datetime.strptime(a['aifstime_utc'],'%Y%m%d%H%M%S').replace(tzinfo=dt.timezone.utc).astimezone(zone)
  if a['rain_trace'] in ('-',None,''):continue
  mm=float(a['rain_trace'])
  if date.hour==9 and date.minute==0:daily[date.date().isoformat()]=mm
  if reading is None:reading={'updated':now,'observed':int(date.timestamp()),'mm':mm,'closing':date.hour==9 and date.minute==0}
 if reading:report['rain']={**reading,'history':sorted(daily.items())[-30:]}
def uv():
 station=os.getenv('ORBIT_UV','').strip()
 if not station:return
 tree=xml.fromstring(get('https://uvdata.arpansa.gov.au/xml/uvvalues.xml'))
 for row in tree.iter('location'):
  if row.get('id','').casefold()!=station.casefold() or row.findtext('status','').lower()!='ok':continue
  stamp=int(dt.datetime.strptime(row.findtext('utcdatetime') or '','%Y/%m/%d %H:%M').replace(tzinfo=dt.timezone.utc).timestamp())
  value=float(row.findtext('index') or '')
  if 0<=now-stamp<=1200 and 0<=value<=30:report['observedUV']={'observed':stamp,'value':value}
def task(fn):
 try:fn()
 except Exception as e:print(fn.__name__,type(e).__name__)
with ThreadPoolExecutor(3) as pool:
 list(pool.map(task,[warnings,rain,forecast,radar,uv]))
put(dst/'report.json',json.dumps(report,separators=(',',':')).encode())
print('sources',list(report),'frames',len(report.get('radar',{}).get('frames',[])),flush=True)
