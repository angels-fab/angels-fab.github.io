/*
 * 옛 '포털로 보내기' 단추(2026-12-03 판 — 이 파일을 불러오던 즐겨찾기)용 안내.
 * 2026-12-04부터 단추 안에 코드를 통째로 담는다(src/api/gw-bridge.js — 다른 주소 스크립트를 막는 사이트 때문). 옛 단추에는 다시 끌어다 놓으라고만 알린다.
 */
(() => {
  let box = document.getElementById('angels-gw-box')
  if (!box) { box = document.createElement('div'); box.id = 'angels-gw-box'; document.body.appendChild(box) }
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:340px;padding:12px 14px;border-radius:8px;background:#1f2328;color:#fff;font:13px/1.6 sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);white-space:pre-line'
  box.textContent = '포털에 게시\n단추가 새로 바뀌었어요\n옛 [포털로 보내기]는 지우고, 포털 공지사항의 [포털에 게시]를 즐겨찾기 막대로 끌어다 놓아 주세요'
  setTimeout(() => box.remove(), 8000)
})()
