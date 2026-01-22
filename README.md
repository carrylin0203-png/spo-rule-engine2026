# 台灣 SPO/現金增資適法性 Rule Backlog 檢核工具（純前端）

本專案是一個零安裝、可離線使用的靜態網站工具。使用者只需打開 `docs/index.html`，即可上傳 `rules.yaml` 與 `inputs.json`，快速檢查輸入資料是否齊全。

## 特色

- 純前端、免安裝、可離線使用
- 支援 YAML/JSON 解析（透過 CDN）
- 支援 dotted key，例如 `issuer.listing_status`
- 一鍵下載 `rule_results.json` 與 `rule_results.csv`
- 內建範例檔案

## 使用方式

1. 開啟 `docs/index.html`。
2. 上傳 `rules.yaml` 與 `inputs.json`。
3. 點選「開始檢核」，即可看到結果表格。
4. 點選下載按鈕輸出 `rule_results.json` 與 `rule_results.csv`。

### 規則格式（rules.yaml）

```yaml
chapters:
  - chapter: "第 1 章：基本資格"
    rules:
      - rule_id: "R1-001"
        trigger_event: "現金增資申請"
        severity: "HIGH"
        inputs_key:
          - "issuer.listing_status"
          - "issuer.board_approval_date"
        description: "檢查上市狀態與董事會決議日期是否齊全。"
```

### 輸入格式（inputs.json）

```json
{
  "issuer": {
    "listing_status": "上市",
    "board_approval_date": "2024-06-30"
  }
}
```

## GitHub Pages 啟用方式

1. 進入 GitHub 專案頁面。
2. 點選 **Settings**。
3. 左側選單進入 **Pages**。
4. Build and deployment 設定為 **Deploy from a branch**。
5. 選擇 **Branch: main** 與 **Folder: /docs**。
6. 儲存後等待部署完成，即可從提供的網址使用。

## 離線使用說明

- 可直接在本機開啟 `docs/index.html` 使用。
- 若需完全離線，請先在有網路環境載入一次（CDN 會快取），或自行下載 CDN 檔案並改為本地引用。

## 效能注意事項

- 若 `rules.yaml` 規則數量過大（數千筆以上），建議分批檢核，避免瀏覽器記憶體壓力。

