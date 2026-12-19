/*
 * 옛 '포털로 보내기' 단추(2026-12-03 판 — 이 파일을 불러오던 즐겨찾기)용 안내.
 * 2026-12-04부터 단추 안에 코드를 통째로 담는다. 2026-12-07 그 단추도 걷고 크롬 확장 프로그램 AI Fill 로 — 옛 단추에는 그걸 받으라고만 알린다.
 */
(() => {
  let box = document.getElementById('angels-gw-box')
  if (!box) { box = document.createElement('div'); box.id = 'angels-gw-box'; document.body.appendChild(box) }
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:340px;padding:12px 14px;border-radius:8px;background:#1f2328;color:#fff;font:13px/1.6 sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);white-space:pre-line'
  box.textContent = '포털에 게시\n이 단추는 이제 쓰지 않아요\n즐겨찾기에서 지우고, 포털 설정의 [AI Fill]에서 새 단추를 받아 주세요'
  setTimeout(() => box.remove(), 8000)
})()
