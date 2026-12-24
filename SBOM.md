# SBOM 軟體物料清單｜人工智慧應用實務研習班第1期 網頁

- 產出日期：2026-11-03（115年11月3日）
- 範圍：`index.html`（主網頁）、`ai-course-draw/index.html`（報告順序抽籤）、`ai-course-feedback/index.html`（課程回饋）
- 主網頁只用原生 HTML／CSS／JavaScript 寫成（含 Canvas 動畫），沒有使用任何第三方元件或外部資源。
- 2026-12-23 增列 `photo-app/`（相片整理），詳見第七節；第一至六節為原研習班網頁。
- 機器可讀版本：`sbom.cdx.json`（CycloneDX 1.5）

## 一、第三方程式元件

| # | 元件 | 版本 | 授權 | 作者／維護者（所在地） | 用途 | 使用頁面 | 載入來源 |
|---|------|------|------|------|------|------|------|
| 1 | jsPDF | 2.5.1 | MIT | James Hall／yWorks GmbH（英國／德國） | 產生 PDF | 抽籤 | cdnjs（Cloudflare，美國） |
| 1a | └ fflate（內含於 jsPDF） | 0.4.x | MIT | Arjun Barrett（美國） | PDF 壓縮 | 抽籤 | 同上 |
| 2 | html2canvas | 1.4.1 | MIT | Niklas von Hertzen（芬蘭） | 將結果表轉為圖片放進 PDF | 抽籤 | cdnjs（Cloudflare，美國） |
| 2a | └ css-line-break、text-segmentation、utrie、base64-arraybuffer（內含） | 2.1.0／1.0.3／1.0.2／1.0.2 | MIT | Niklas von Hertzen（芬蘭） | 斷行、文字處理 | 抽籤 | 同上 |

說明：jsPDF 的選用相依套件 canvg、dompurify 只在使用 `.html()` 或 SVG 功能時才會載入，本頁未使用，所以不會載入。

## 二、字型
- 使用作業系統內建字型：Microsoft JhengHei 微軟正黑體（Windows）／PingFang TC（macOS、iOS），不另外下載字型。
- **已移除** Google Fonts「Noto Sans TC」。這套字型源自思源黑體（Source Han Sans），由 Adobe 與 Google 主導開發，但字形設計合作廠商之一為中國大陸常州華文（Changzhou SinoType）。

## 三、外部服務與資源
| 項目 | 提供者 | 說明 |
|------|------|------|
| GitHub Pages | GitHub, Inc.（美國，Microsoft 旗下） | 網頁託管 |
| cdnjs | Cloudflare, Inc.（美國） | 提供上述 2 個 JS 函式庫 |
| reurl.cc 短網址 | reurl.cc（經營者待確認） | 只是回饋頁上的超連結和 QR Code 內容，網頁不會載入它的任何程式 |
| QR Code 圖片 | 使用者提供 | 以 base64 內嵌在 html 中 |

## 四、瀏覽器內建功能（不屬於第三方元件）
Web Audio API（背景音樂、音效）、Web Crypto `crypto.getRandomValues`（亂數抽籤）、Clipboard API（複製網址）。

## 五、確認結果
- 兩個網頁的程式元件、字型及託管、CDN 服務，都沒有來自中國大陸的廠商或元件。
- 程式不蒐集、也不送出任何個人資料；抽籤結果只存在當下的瀏覽器畫面中。
- 待確認：reurl.cc 的經營者及所在地沒有公開資料可查證。如有疑慮，建議改用回饋表單的原始網址，或機關自己的短網址服務。

## 六、完整性雜湊（SHA-256，npm 官方套件檔）
- jspdf.umd.min.js：`98ccf17aa10c20bb1301762618fcc9b6ab3a4e7f26b6071d64d0b41154df3875`
- html2canvas.min.js：`e87e550794322e574a1fda0c1549a3c70dae5a93d9113417a429016838eab8cb`

## 七、photo-app/（相片整理）　增列日期：2026-12-23

| # | 元件 | 版本 | 授權 | 作者／維護者（所在地） | 用途 | 載入來源 |
|---|------|------|------|------|------|------|
| 3 | TensorFlow.js（`tf.min.js`，含 core、cpu／webgl backend、converter、data、layers） | 4.22.0 | Apache-2.0 | Google LLC（美國） | 在手機上執行影像辨識 | 本站（取自 npm `@tensorflow/tfjs`） |
| 3a | └ seedrandom 等內含相依套件 | 待確認 | MIT（seedrandom） | David Bau（美國） | 亂數 | 同上 |
| 4 | COCO-SSD（`coco-ssd.min.js`） | 2.2.3 | Apache-2.0 | Google LLC（美國） | 物件偵測 | 本站（取自 npm `@tensorflow-models/coco-ssd`） |
| 5 | COCO-SSD 模型權重（`model/`） | 隨下述套件 1.0.6 | Apache-2.0（套件宣告） | 模型：Google；封裝：Dave Conway-Jones（`node-red-contrib-tfjs-coco-ssd`） | 辨識約 80 類物品 | 本站（取自上述第三方 npm 套件） |

外部服務：僅 GitHub Pages 託管。程式與模型都由本站提供，不使用 CDN。

字型：使用系統內建字型（PingFang TC）。

資料處理：相片只在瀏覽器內處理，不上傳。人名、地點名稱、內容概要、問候語存在該裝置的 localStorage。

待確認事項：
- 模型權重取自第三方重新封裝的套件，**尚未與 Google 官方發布檔比對**。
- `tf.min.js` 內含的相依套件清單與版本尚未逐一盤點。
- 為讓 TensorFlow.js 執行，網頁的 CSP 開放了 `unsafe-eval`。

完整性雜湊（SHA-256，本站實際檔案）：
- tf.min.js：`300dfae273d20b4046f46a06d735688f03675a807561e9bcb5f664eb2f3d2831`
- coco-ssd.min.js：`8875b8c1bb57723990c9d6506226e0e51cd21b8b6943eb53201086096de52df5`
- model/model.json：`3770b2528339b1e3340cb74360e1e40401816b009779aeb8d0cce3a4353ea3a9`
- model/group1-shard1of5：`0e7af0f713e98521252321f7f84892c31cefccccec3ac64c84e5065b75ed5646`
- model/group1-shard2of5：`74cc6cfc2c4510c9cd81b8ad4cebf6f6a8f305119bb365ce0eb96276da38519a`
- model/group1-shard3of5：`50383033f893eae136392a403e8f70ade5efd90867df5695c4ca5ac640e14f38`
- model/group1-shard4of5：`d856dc534c780068bbf6c666ce1516df2c8433d87578aa31fcdf197de7058cc2`
- model/group1-shard5of5：`3d356f1fb6dfca6af78c56db34d9326706d0196e303f9de6b04f236ca79ed309`
