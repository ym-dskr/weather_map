# 官署天気マップ

Flask ベースの軽量サーバーで主要10官署の JMA＋Open-Meteo 天気予報を収集し、Leaflet 地図＋カード/表/Highcharts でインタラクティブに表示します。仕様は `SPEC.md` を参照してください。

## 要件

- Python 3.11+（Raspberry Pi Zero 2 では 3.11 を推奨）
- 依存パッケージ: `Flask`, `requests`

## 起動方法

```bash
pip install -r requirements.txt
python app.py
```

環境変数 `FORECAST_INTERVAL` で更新間隔（秒）を設定可能（デフォルト 3 時間）。`PORT` を設定すればポート変更もできます。

## 運用

- 本サービスは単一のプロセス/スレッドでデータ取得と提供を行うため、systemd などに組み込んで `Restart=always` で運用してください。
- UI は `static/` 内の `index.html` から提供され、Leaflet 地図に加えてカード、テーブル、スパークラインで視覚的フィードバックを与える構成です。
