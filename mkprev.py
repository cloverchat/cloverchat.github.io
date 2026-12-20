import re
h=open('index.html',encoding='utf-8').read()
h=re.sub(r'<script[^>]*src="[^"]*"[^>]*>\s*</script>','',h)
h=re.sub(r'<script type="module">.*?</script>','',h,flags=re.S)
h=re.sub(r'<script>\s*if\("serviceWorker".*?</script>','',h,flags=re.S)
h=h.replace('<section id="app" class="app" hidden aria-label','<section id="app" class="app open contacts-mode" aria-label')
h=h.replace('<section id="settingsPage" class="settings-page" hidden','<section id="settingsPage" class="settings-page"')
h=h.replace('<button id="tabSettings" class="tab" type="button">','<button id="tabSettings" class="tab active" type="button">')
h=h.replace('<button id="tabChats" class="tab active" type="button">','<button id="tabChats" class="tab" type="button">')
h=h.replace('<div id="empty" class="empty-state">','<div id="empty" class="empty-state" hidden>')
h=h.replace('<div id="chatList" class="list" role="list" aria-label="المحادثات">','<div id="chatList" class="list" role="list" aria-label="المحادثات" hidden>')
prov_google='<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 40.2 44 35 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>'
prov_github='<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="#fff" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>'
prov_tg='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#29A9EB"/><path fill="#fff" d="M5.5 11.9l11.6-4.5c.5-.2 1 .1.9.9l-2 9.4c-.1.6-.5.7-1 .4l-2.7-2-1.3 1.3c-.2.2-.3.3-.6.3l.2-2.8 5.1-4.6c.2-.2 0-.3-.3-.1l-6.3 4-2.7-.8c-.6-.2-.6-.6-.1-.8z"/></svg>'
rows=''
rows+='<button type="button" class="btn ghost linked"><span class="prov-ic">'+prov_google+'</span><span class="prov-tx"><span class="prov-name"><b>Google</b><span class="prov-ok" aria-hidden="true">✅</span></span><span class="prov-val">(\u2066eldinalam91@gmail.com\u2069)</span></span></button>'
rows+='<button type="button" class="btn ghost linked"><span class="prov-ic">'+prov_github+'</span><span class="prov-tx"><span class="prov-name"><b>GitHub</b><span class="prov-ok" aria-hidden="true">✅</span></span><span class="prov-val">(\u2066acrft\u2069)</span></span></button>'
rows+='<button type="button" class="btn ghost linked no-val"><span class="prov-ic">'+prov_tg+'</span><span class="prov-tx"><span class="prov-name"><b>Telegram</b><span class="prov-ok" aria-hidden="true">✅</span></span></span></button>'
h=h.replace('<div id="linked"></div>','<div id="linked">'+rows+'</div>')
h=h.replace('<small class="brand-ver" data-ver hidden></small>','<small class="brand-ver" data-ver>5.93</small>')
h=h.replace('<span id="updStatus">جار التحقق...</span>','<span id="updStatus">جار التحقق...</span>')
h=h.replace('<i data-lucide="log-out" aria-hidden="true"></i>','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>')
h=h.replace('</body>','<style>@font-face{font-family:Roboto;font-weight:400;src:url("../roboto400.ttf")}@font-face{font-family:Roboto;font-weight:700;src:url("../roboto700.ttf")}@font-face{font-family:Roboto;font-weight:900;src:url("../roboto900.ttf")}@font-face{font-family:Twemoji;src:url("../tw.ttf")}html,body,.prov-ok{font-family:Tajawal,Twemoji,system-ui,sans-serif}</style></body>')
h=h.replace('<span>بتستقبل الرسائل وهي مقفولة</span>','<span>شغالة - بتستقبل الرسائل وهي مقفولة</span>')
open('preview.html','w',encoding='utf-8').write(h)
print('ok')
