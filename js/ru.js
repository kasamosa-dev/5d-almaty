"use strict";
const form = document.getElementById("membership-form");
const button = form.querySelector('button[type="submit"]');
const notice = document.getElementById("form-notice");
const fields = ["name", "phone", "email"].map(id => document.getElementById(id));
let ready = false, busy = false, requestId = null, lastPayload = null, privacyVersion = null;
fields.forEach(field => field.addEventListener("input", () => field.setCustomValidity("")));
form.noValidate=true;
async function initialize() {
  if (location.protocol === "file:") { notice.textContent = "Предварительный просмотр. Отправка заявки доступна только на сайте."; return; }
  try {
    const response = await fetch("/api/config");
    if (!response.ok) throw new Error();
    const config = await response.json();
    document.getElementById("privacy-operator").textContent = config.privacy.operator || "Уточняется";
    if(config.privacy.retention !== "신청 처리 완료 후 5년") {
      document.getElementById("privacy-retention").textContent="Уточняется";
      throw new Error();
    }
    if (!config.ready) throw new Error();
    privacyVersion = config.privacy.version;
    ready = true; button.disabled = false;
    notice.textContent = "Заполните форму и нажмите «Подать заявку на участие».";
  } catch { notice.textContent = "Регистрация пока недоступна. Свяжитесь с нами через WhatsApp."; }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!ready || busy) return;
  fields.forEach(field => { field.value = field.value.trim(); field.setCustomValidity(field.value ? "" : "Заполните это поле."); });
  const consent=document.getElementById('consent');
  consent.setCustomValidity(consent.checked?"":"Для подачи заявки необходимо ваше согласие.");
  if(!/^\+?[\d ()-]{7,30}$/.test(fields[1].value)) fields[1].setCustomValidity("Укажите номер телефона с кодом страны, например +7 700 123 45 67.");
  if(fields[2].validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields[2].value)) fields[2].setCustomValidity("Укажите адрес электронной почты, например name@example.com.");
  if (!form.reportValidity()) return;
  const [name, phone, email] = fields.map(field => field.value);
  const payload = { name, phone, email, consent: document.getElementById("consent").checked, website: document.getElementById("website").value, privacyVersion };
  const serialized = JSON.stringify(payload);
  if (!requestId || lastPayload !== serialized) { requestId = crypto.randomUUID(); lastPayload = serialized; }
  busy = true; button.disabled = true; button.textContent = "Отправка…";
  notice.textContent = "Отправляем вашу заявку.";
  try {
    const response = await fetch("/api/applications", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,requestId})});
    const result = await response.json();
    if (!response.ok) {notice.textContent=response.status===400?"Проверьте имя, телефон, электронную почту и согласие на обработку данных. Если ошибка повторится, обновите страницу.":"Не удалось подтвердить получение заявки. Повторите попытку, не меняя данные.";return;}
    form.reset(); requestId = null; lastPayload = null;
    notice.textContent = "Спасибо! Ваша заявка принята.";
  } catch (error) { notice.textContent = "Не удалось подтвердить получение заявки. Повторите попытку."; }
  finally { busy = false; button.disabled = false; button.textContent = "Подать заявку на участие"; }
});
initialize();
