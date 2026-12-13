'use strict';
(() => {
  const panel = document.getElementById('install-panel');
  const button = document.getElementById('install-app');
  const status = document.getElementById('install-message');
  const offline = document.getElementById('offline-notice');
  const standalone = window.matchMedia('(display-mode: standalone)');
  let prompt = null;
  function updateDisplay() { panel.hidden = standalone.matches || navigator.standalone === true; }
  function updateConnection() { offline.hidden = navigator.onLine; }
  updateDisplay(); updateConnection();
  standalone.addEventListener('change', updateDisplay);
  window.addEventListener('online', updateConnection);
  window.addEventListener('offline', updateConnection);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); prompt = event; button.hidden = false;
  });
  button.addEventListener('click', async () => {
    if (!prompt) return;
    const pending = prompt; prompt = null; button.hidden = true;
    try {
      await pending.prompt();
      const choice = await pending.userChoice;
      status.textContent = choice.outcome === 'accepted' ? '설치를 요청했습니다. 홈 화면에서 5D 관리자 아이콘을 확인해 주세요.' : '설치는 나중에 다시 진행할 수 있습니다.';
    } catch { status.textContent = '브라우저 메뉴의 앱 설치 또는 홈 화면에 추가를 이용해 주세요.'; }
  });
  window.addEventListener('appinstalled', () => { prompt = null; panel.hidden = true; });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('/admin-sw.js', {scope: '/', updateViaCache: 'none'}).catch(() => {
      status.textContent = '설치 준비를 마치지 못했습니다. 인터넷 연결을 확인한 뒤 새로고침해 주세요.';
    });
  }
})();
