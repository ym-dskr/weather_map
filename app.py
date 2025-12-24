"""Flask-based weather server that fetches JMA + Open-Meteo data and serves API + static files."""

from __future__ import annotations

import os
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, send_from_directory

OFFICES: List[Dict[str, Any]] = [
    {"id": "sapporo", "label": "Sapporo (Hokkaido)", "code": "016000", "lat": 43.06417, "lon": 141.34694},
    {"id": "sendai", "label": "Sendai (Tohoku)", "code": "040000", "lat": 38.26821, "lon": 140.86936},
    {"id": "niigata", "label": "Niigata (Hokuriku)", "code": "150000", "lat": 37.91607, "lon": 139.0364},
    {"id": "kanazawa", "label": "Kanazawa (Hokuriku)", "code": "170000", "lat": 36.59444, "lon": 136.62557},
    {"id": "tokyo", "label": "Tokyo (Kanto)", "code": "130000", "lat": 35.682839, "lon": 139.759455},
    {"id": "nagoya", "label": "Nagoya (Tokai)", "code": "230000", "lat": 35.181446, "lon": 136.906398},
    {"id": "osaka", "label": "Osaka (Kinki)", "code": "270000", "lat": 34.702513, "lon": 135.495965},
    {"id": "hiroshima", "label": "Hiroshima (Chugoku)", "code": "340000", "lat": 34.3853, "lon": 132.4553},
    {"id": "fukuoka", "label": "Fukuoka (Kyushu)", "code": "400000", "lat": 33.5903, "lon": 130.4017},
    {"id": "naha", "label": "Naha (Okinawa)", "code": "471000", "lat": 26.2124, "lon": 127.6792},
]
OFFICE_MAP: Dict[str, Dict[str, Any]] = {office["id"]: office for office in OFFICES}

FETCH_URL = "https://www.jma.go.jp/bosai/forecast/data/forecast/{code}.json"
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
REQUEST_TIMEOUT = 12

def _get_env_int(name: str, default: int) -> int:
  """Read an int from env (.env loaded), fallback to default on missing/invalid."""
  try:
    return int(os.environ.get(name, default))
  except (TypeError, ValueError):
    return default

UPDATE_INTERVAL = _get_env_int("FORECAST_INTERVAL", 3 * 60 * 60)  # default 3 hours
PORT = _get_env_int("PORT", 5000)

forecast_store: Dict[str, Any] = {}
last_update: str | None = None
last_errors: List[str] = []
next_run: str | None = None
state_lock = threading.Lock()

app = Flask(__name__, static_folder="static", static_url_path="")

# Load .env values early so environment-dependent settings apply.
load_dotenv()


def fetch_json(url: str, params: Dict[str, str] | None = None) -> Any:
    """Fetch JSON with a small User-Agent for polite access."""
    headers = {"User-Agent": "weather-map/1.0"}
    response = requests.get(url, params=params, headers=headers, timeout=REQUEST_TIMEOUT)
    response.raise_for_status()
    return response.json()


def fetch_office_forecast(code: str) -> Any:
    return fetch_json(FETCH_URL.format(code=code))


def fetch_open_meteo(lat: float, lon: float) -> Any:
    params = {
        "latitude": str(lat),
        "longitude": str(lon),
        "hourly": "temperature_2m,precipitation,shortwave_radiation,windspeed_10m,weathercode",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,shortwave_radiation_sum,weathercode,windspeed_10m_mean",
        "current_weather": "true",
        "timezone": "Asia/Tokyo",
        "forecast_days": "7",
        "windspeed_unit": "ms",
    }
    return fetch_json(OPEN_METEO_URL, params=params)


def update_forecasts() -> None:
    """Pull forecasts for every office and refresh the in-memory store."""
    global forecast_store, last_update, last_errors
    new_data: Dict[str, Any] = {}
    errors: List[str] = []

    for office in OFFICES:
        office_payload: Dict[str, Any] = {}
        try:
            office_payload["jma"] = fetch_office_forecast(office["code"])
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{office['label']} (JMA): {exc}")

        try:
            office_payload["open_meteo"] = fetch_open_meteo(office["lat"], office["lon"])
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{office['label']} (Open-Meteo): {exc}")

        if office_payload:
            new_data[office["id"]] = office_payload

    with state_lock:
        if new_data:
            forecast_store = new_data
            last_update = datetime.now(timezone.utc).isoformat(timespec="seconds")
        last_errors = errors[-5:]


class ForecastScheduler(threading.Thread):
    daemon = True

    def __init__(self, interval: int) -> None:
        super().__init__()
        self.interval = interval

    def run(self) -> None:
        global next_run
        while True:
            start = datetime.now(timezone.utc)
            update_forecasts()
            next_run_time = start + timedelta(seconds=self.interval)
            with state_lock:
                next_run = next_run_time.isoformat(timespec="seconds")
            elapsed = (datetime.now(timezone.utc) - start).total_seconds()
            sleep_for = max(0, self.interval - elapsed)
            time.sleep(sleep_for)


@app.route("/api/forecasts")
def api_forecasts() -> Any:
    with state_lock:
        payload = {
            "offices": OFFICE_MAP,
            "forecasts": forecast_store,
            "last_update": last_update,
            "interval": UPDATE_INTERVAL,
            "next_run": next_run,
            "errors": last_errors,
            "office_count": len(OFFICES),
        }
    return jsonify(payload)


@app.route("/api/status")
def api_status() -> Any:
    with state_lock:
        payload = {
            "last_update": last_update,
            "next_run": next_run,
            "errors": last_errors,
            "office_count": len(OFFICES),
        }
    return jsonify(payload)


@app.route("/")
def index() -> Any:
    return send_from_directory(app.static_folder, "index.html")


@app.route("/<path:path>")
def static_proxy(path: str) -> Any:
    return send_from_directory(app.static_folder, path)


def create_app() -> Flask:
    """For WSGI servers."""
    return app


def main() -> None:
    update_forecasts()
    ForecastScheduler(UPDATE_INTERVAL).start()
    app.run(host="0.0.0.0", port=PORT, threaded=True, use_reloader=False)


if __name__ == "__main__":
    main()
