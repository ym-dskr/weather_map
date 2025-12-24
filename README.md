# 官署天気マップ

Flask ベースの軽量サーバーで主要 10 官署の天気を収集し、Leaflet 地図＋カード/表/Highcharts で可視化します。現在は Open-Meteo を中心に、JMA も併せて取得してバックエンドに保持しています。

## 主な機能

- Leaflet 地図に 10 官署のピンを表示し、クリックで詳細を展開
- 概要カード: 直近の天気/平均気温/降水合計/最大風速など（更新以降 24h 集計）
- グラフ:
  - 上段: 1 時間単位（スライダーで任意範囲、降水・日射合計と瞬間風速を描画）
  - 下段: 1 日単位（最高/最低・日降水合計・日射合計 Wh/m²・平均風速を別軸で表示）
- 表: 1 日単位と 1 時間単位のテーブルを切り替え表示
- 天気コードに応じてカード配色が変化（晴れ/曇/雨・雷/雪）
- API: `/api/forecasts`（データと更新時刻の取得）

## 要件

- Python 3.11+
- 依存パッケージ: `Flask`, `requests`（`pyproject.toml` 参照）

## 使い方

```bash
# 依存のインストール（uv を利用）
uv sync

# サーバー起動
uv run python app.py
```

- 環境変数:
  - `FORECAST_INTERVAL`: 取得間隔（秒）。デフォルト 3 時間。
  - `PORT`: サーバーのポート。デフォルト 5000。
- ブラウザで `http://localhost:5000` を開くと UI が表示されます。

`.env` 例（ルートに配置）
```
FORECAST_INTERVAL=10800
PORT=5000
```

## 運用のヒント

- 単一プロセスの定期取得なので systemd などで `Restart=always` を推奨。
- UI は `static/` 配下で提供。`main.js` にグラフやスライダーのロジック、`styles.css` に配色/レイアウトがあります。
- データソース: Open-Meteo（毎時/日次）、JMA 予報（バックアップ用途）。ネットワークが制限される環境では取得失敗時のリトライを考慮してください。

### systemd での常駐例（3 時間ごと更新）

`/etc/systemd/system/weather.service` 例:

```ini
[Unit]
Description=Weather map service
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=/home/yutapizero2/weather
ExecStart=/usr/bin/env uv run python app.py
Restart=always
Environment=FORECAST_INTERVAL=10800
Environment=PORT=5000

[Install]
WantedBy=multi-user.target
```

反映:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now weather.service
```

`FORECAST_INTERVAL` は秒単位で設定（10800 秒 = 3 時間）。PORT は任意で変更できます。
