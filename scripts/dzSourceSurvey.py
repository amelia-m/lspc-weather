"""A by-hand run of the template plan's setup lookups for one point (read-only).

Usage: python3 survey.py <lat> <lon>. Writes the raw answers beside itself.
"""
import json
import math
import subprocess
import sys

LAT, LON = float(sys.argv[1]), float(sys.argv[2])
UA = "dz-weather-template-survey"
HERE = "_scratch/sdaz/"  # raw answers, not committed


def get(url, name):
    out = HERE + name
    code = subprocess.run(
        ["curl", "-s", "-m", "60", "-A", UA, "-H", "Accept: application/geo+json, application/json", url, "-o", out, "-w", "%{http_code}"],
        capture_output=True, text=True,
    ).stdout
    print(f"GET {url} -> {code}")
    try:
        return json.load(open(out))
    except Exception as e:  # noqa: BLE001
        print("  not JSON:", e)
        return None


def miles(lat, lon):
    r = 3958.8
    a, b = math.radians(LAT), math.radians(lat)
    d = math.radians(lat - LAT)
    e = math.radians(lon - LON)
    h = math.sin(d / 2) ** 2 + math.cos(a) * math.cos(b) * math.sin(e / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def bearing(lat, lon):
    a, b = math.radians(LAT), math.radians(lat)
    e = math.radians(lon - LON)
    y = math.sin(e) * math.cos(b)
    x = math.cos(a) * math.sin(b) - math.sin(a) * math.cos(b) * math.cos(e)
    deg = (math.degrees(math.atan2(y, x)) + 360) % 360
    pts = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    return pts[int((deg + 11.25) // 22.5) % 16]


point = get(f"https://api.weather.gov/points/{LAT},{LON}", "point.json")["properties"]
print("grid", point["gridId"], point["gridX"], point["gridY"], "| tz", point["timeZone"], "| radar", point["radarStation"])

stations = get(point["observationStations"], "stations.json")
near = []
for f in stations["features"]:
    p = f["properties"]
    lon, lat = f["geometry"]["coordinates"]
    near.append((miles(lat, lon), p["stationIdentifier"], p["name"], bearing(lat, lon), round(p["elevation"]["value"] * 3.28084)))
near.sort()
print(f"NWS observation stations for the gridpoint: {len(near)}")
for d, sid, name, brg, elev in near[:10]:
    print(f"  {sid:6} {d:5.1f} mi {brg:3}  {elev:5} ft  {name}")

iem = get("https://mesonet.agron.iastate.edu/geojson/network/AZ_ASOS.geojson", "iem_az_asos.json")
online = {f["properties"]["sid"]: f["properties"] for f in iem["features"]}
print(f"IEM AZ_ASOS: {len(online)} stations")
cur = get("https://mesonet.agron.iastate.edu/api/1/currents.json?network=AZ_ASOS", "iem_currents.json")
latest = {r["station"]: r for r in cur["data"]}
for d, sid, name, brg, elev in near[:10]:
    short = sid[1:] if sid.startswith("K") else sid
    meta = online.get(short)
    rec = latest.get(short)
    print(f"  {sid:6} IEM {'yes' if meta else 'no '} online={meta.get('online') if meta else '-'}  last report {rec.get('utc_valid') if rec else '-'}  raw={'yes' if rec and rec.get('raw') else 'no'}")

taf = get("https://api.weather.gov/products/types/TAF/locations", "taf_locations.json")
codes = set(taf["locations"].keys())
print(f"NWS TAF locations: {len(codes)}")
for d, sid, name, brg, elev in near[:25]:
    short = sid[1:] if sid.startswith("K") else sid
    if short in codes:
        print(f"  TAF at {sid} {d:5.1f} mi {brg}  {name}")

radar = get(f"https://api.weather.gov/radar/stations/{point['radarStation']}", "radar.json")
if radar:
    lon, lat = radar["geometry"]["coordinates"]
    print("radar", point["radarStation"], radar["properties"].get("name"), f"{miles(lat, lon):.0f} mi {bearing(lat, lon)}")
