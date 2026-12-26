const langButton = document.querySelector('#language');
let chinese = navigator.language.startsWith('zh');
try {
  const saved = localStorage.getItem('fernarc-language');
  if (saved) chinese = saved === 'zh';
} catch {}
function setLanguage() {
  document.documentElement.lang = chinese ? 'zh-CN' : 'en';
  langButton.querySelector('span').textContent = chinese ? 'EN' : '中文';
  for (const el of document.querySelectorAll('[data-zh]')) {
    el.dataset.en ??= el.textContent;
    el.textContent = chinese ? el.dataset.zh : el.dataset.en;
  }
  window.dispatchEvent(new Event('studio-language'));
}
setLanguage();
langButton.onclick = () => {
  chinese = !chinese;
  setLanguage();
  try { localStorage.setItem('fernarc-language', chinese ? 'zh' : 'en'); } catch {}
};
