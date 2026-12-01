"""ホットペッパー グルメサーチAPIを使った、現在地付近のレストラン検索アプリ。

画面は3つ:
  /            検索条件入力画面
  /search      検索結果画面（ページング付き）
  /shop/<id>   店舗詳細画面
"""
import math
import os

import requests
from dotenv import load_dotenv
from flask import Flask, abort, render_template, request, url_for

load_dotenv()  # .env ファイルの中身を環境変数として読み込む

app = Flask(__name__)

API_URL = "https://webservice.recruit.co.jp/hotpepper/gourmet/v1/"
API_KEY = os.environ.get("HOTPEPPER_API_KEY", "")
PER_PAGE = 10  # 1ページに表示する店舗数

# APIの range パラメータの値 → 画面に表示する文字
RANGES = {"1": "300m", "2": "500m", "3": "1km", "4": "2km", "5": "3km"}
DEFAULT_RANGE = "3"

# APIのジャンルコード → ジャンル名
GENRES = {
    "G001": "居酒屋", "G002": "ダイニングバー・バル", "G003": "創作料理",
    "G004": "和食", "G005": "洋食", "G006": "イタリアン・フレンチ",
    "G007": "中華", "G008": "焼肉・ホルモン", "G009": "アジア・エスニック",
    "G010": "各国料理", "G011": "カラオケ・パーティ", "G012": "バー・カクテル",
    "G013": "ラーメン", "G014": "カフェ・スイーツ", "G015": "その他グルメ",
    "G016": "お好み焼き・もんじゃ", "G017": "韓国料理",
}


class ApiError(Exception):
    """APIの呼び出しに失敗したときのエラー。画面に表示するメッセージを持つ。"""


def call_api(**params):
    """ホットペッパーAPIを呼び出し、results の中身を返す。"""
    if not API_KEY:
        raise ApiError("APIキーが設定されていません。.env ファイルを確認してください。")
    params.update(key=API_KEY, format="json")
    try:
        res = requests.get(API_URL, params=params, timeout=10)
        res.raise_for_status()
        results = res.json()["results"]
    except (requests.RequestException, ValueError, KeyError):
        raise ApiError("お店の情報を取得できませんでした。少し時間をおいてもう一度お試しください。")
    if "error" in results:
        raise ApiError(results["error"][0].get("message", "APIでエラーが発生しました。"))
    return results


@app.route("/")
def index():
    return render_template(
        "index.html", ranges=RANGES, default_range=DEFAULT_RANGE, genres=GENRES
    )


@app.route("/search")
def search():
    # --- 1. 入力値のチェック（画面から来た値は信用しない） ---
    try:
        lat = float(request.args["lat"])
        lng = float(request.args["lng"])
    except (KeyError, ValueError):
        return render_template("error.html", message="現在地が取得できていません。もう一度検索してください。"), 400
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return render_template("error.html", message="位置情報が正しくありません。"), 400

    range_code = request.args.get("range", DEFAULT_RANGE)
    if range_code not in RANGES:
        range_code = DEFAULT_RANGE
    genre = request.args.get("genre", "")
    if genre not in GENRES:
        genre = ""
    keyword = request.args.get("keyword", "").strip()[:50]
    page = max(request.args.get("page", 1, type=int), 1)

    # --- 2. APIを呼ぶ ---
    params = {
        "lat": lat, "lng": lng, "range": range_code,
        "count": PER_PAGE, "start": (page - 1) * PER_PAGE + 1,
    }
    if genre:
        params["genre"] = genre
    if keyword:
        params["keyword"] = keyword
    try:
        results = call_api(**params)
    except ApiError as e:
        return render_template("error.html", message=str(e)), 502

    total = int(results["results_available"])
    total_pages = max(math.ceil(total / PER_PAGE), 1)

    # --- 3. ページ移動用のURLを作る関数（テンプレートから呼ぶ） ---
    base_query = {"lat": lat, "lng": lng, "range": range_code, "genre": genre, "keyword": keyword}

    def page_url(n):
        return url_for("search", **base_query, page=n)

    return render_template(
        "results.html",
        shops=results["shop"], total=total, page=page, total_pages=total_pages,
        range_label=RANGES[range_code], page_url=page_url,
    )


@app.route("/shop/<shop_id>")
def detail(shop_id):
    try:
        results = call_api(id=shop_id)
    except ApiError as e:
        return render_template("error.html", message=str(e)), 502
    if not results["shop"]:
        abort(404)
    return render_template("detail.html", shop=results["shop"][0])


@app.errorhandler(404)
def not_found(_e):
    return render_template("error.html", message="ページが見つかりませんでした。"), 404


if __name__ == "__main__":
    app.run(debug=True)
