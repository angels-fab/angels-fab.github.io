/*
 * 포털 규정 반영(2026-11-30) — GIST 원규관리시스템(law.gist.ac.kr) 화면에서 즐겨찾기 '포털 규정 반영'으로 부른다.
 * 포털 자료·링크 > 원내 규정 > [반영하기]가 이 화면을 새 창으로 열며 창 이름에 일회용 열쇠(30분)를 싣는다 — 'angels-rules:<열쇠>'.
 * 원규2 · 매뉴얼은 로그인해야 열려서 서버가 직접 못 받는다 → 로그인된 이 브라우저가 상세 · 본문 · 첨부를 읽어 포털 서버 함수(rules)로 보낸다.
 * 비밀번호 · 열쇠를 저장하지 않는다. 서버 쪽: supabase/functions/rules (op pending · file · apply)
 */
(async () => {
  const FN = 'https://rmvutlhdcfkqubzrckqf.supabase.co/functions/v1/rules'
  let box = document.getElementById('angels-rules-box')
  if (!box) { box = document.createElement('div'); box.id = 'angels-rules-box'; document.body.appendChild(box) }
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:380px;padding:12px 14px;border-radius:8px;background:#1f2328;color:#fff;font:13px/1.6 sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);white-space:pre-line'
  const say = (t) => { box.textContent = '포털 규정 반영\n' + t }
  if (location.hostname !== 'law.gist.ac.kr') return say('원규관리시스템(law.gist.ac.kr) 화면에서 눌러 주세요')
  // 열쇠 — 포털이 이 창을 열 때 창 이름(window.name)에 싣는다. 주소 뒤 #angels-rules= 는 원규관리시스템이 화면을 열며 지워 버려 예비로만
  const token = (window.name.match(/^angels-rules:([0-9a-f]{48})$/) || location.hash.match(/angels-rules=([0-9a-f]{48})/) || [])[1]
  if (!token) return say('포털 원내 규정에서 [반영하기]를 눌러 이 화면을 열어 주세요')
  const call = async (body) => {
    const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, ...body }) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok || j.error) throw new Error(j.error || `서버 ${r.status}`)
    return j
  }
  const get = async (u) => (await fetch(u, { headers: { 'X-Requested-With': 'XMLHttpRequest' } })).text()
  const b64 = async (blob) => {
    const buf = new Uint8Array(await blob.arrayBuffer())
    let out = ''
    for (let i = 0; i < buf.length; i += 0x8000) out += String.fromCharCode(...buf.subarray(i, i + 0x8000))
    return btoa(out)
  }
  try {
    const { pending } = await call({ op: 'pending' })
    if (!pending.length) return say('반영할 개정이 없어요')
    let done = 0
    const fail = []
    for (const p of pending) {
      say(`${done + fail.length + 1}/${pending.length} ${p.title}`)
      try {
        const detail = await get(`/lmxsrv/law/lawDetail_areaC.do?SEQ=${p.doc_id}&SEQ_HISTORY=0&PAGE_MODE=1&LAWGROUP=${p.lawgroup}&TREE_MODE=1`)
        if (detail.length < 500) throw new Error('원규관리시스템에 로그인해 주세요')
        const m = detail.match(/lawFullContent\.do\?SEQ=\d+&(?:amp;)?SEQ_HISTORY=(\d+)/)
        const hs = m ? Number(m[1]) : Number((detail.match(/fileDown\('(\d+)'/) || [])[1] || 0)
        const content = m ? await get(`/lmxsrv/law/lawFullContent.do?SEQ=${p.doc_id}&SEQ_HISTORY=${hs}`) : ''
        const ids = [...new Set([...content.matchAll(/fileDown\('(\d+)',\s*'attach'\)/g)].map((x) => x[1]))]
        const files = []
        for (const [i, id] of ids.entries()) {
          const r = await fetch('/lmxsrv/fileDown.do', { method: 'POST', body: new URLSearchParams({ FILE_SEQ: id, FILE_TYPE: 'attach' }) })
          const cd = decodeURIComponent((r.headers.get('content-disposition') || '').replace(/\+/g, ' '))
          const name = (cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)/i) || [])[1] || `첨부_${id}.hwp`
          const { key } = await call({ op: 'file', doc_id: p.doc_id, n: i + 1, name, b64: await b64(await r.blob()) })
          files.push({ key, name })
        }
        await call({ op: 'apply', doc_id: p.doc_id, hs, detail, content: content || null, files })
        done++
      } catch (e) { fail.push(`${p.title}: ${e.message}`) }
    }
    say(`${done}건 반영했어요${fail.length ? `\n반영하지 못한 것 — ${fail.join(' · ')}` : ''}\n포털 화면을 새로고침해 주세요`)
  } catch (e) { say('반영하지 못했어요 — ' + e.message) }
})()
