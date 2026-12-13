"use strict";
const form = document.getElementById("membership-form");
const button = form.querySelector('button[type="submit"]');
const notice = document.getElementById("form-notice");
const fields = ["name", "phone", "email"].map(id => document.getElementById(id));
let ready = false, busy = false, requestId = null, lastPayload = null, privacyVersion = null;
fields.forEach(field => field.addEventListener("input", () => field.setCustomValidity("")));
async function initialize() {
  if (location.protocol === "file:") { notice.textContent = "온라인 공개 후 신청할 수 있습니다. 지금은 WhatsApp으로 문의해 주세요."; return; }
  try {
    const response = await fetch("/api/config");
    if (!response.ok) throw new Error();
    const config = await response.json();
    document.getElementById("privacy-operator").textContent = config.privacy.operator || "미확정";
    document.getElementById("privacy-retention").textContent = config.privacy.retention || "미확정";
    if (!config.ready) throw new Error();
    privacyVersion = config.privacy.version;
    ready = true; button.disabled = false;
    notice.textContent = "신청 내용을 입력하고 신청 버튼을 눌러 주세요.";
  } catch { notice.textContent = "신청 접수 준비 중입니다. WhatsApp으로 문의해 주세요."; }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!ready || busy) return;
  fields.forEach(field => { field.value = field.value.trim(); field.setCustomValidity(field.value ? "" : "이 항목을 입력해 주세요."); });
  if (!form.reportValidity()) return;
  const [name, phone, email] = fields.map(field => field.value);
  const payload = { name, phone, email, consent: document.getElementById("consent").checked, website: document.getElementById("website").value, privacyVersion };
  const serialized = JSON.stringify(payload);
  if (!requestId || lastPayload !== serialized) { requestId = crypto.randomUUID(); lastPayload = serialized; }
  busy = true; button.disabled = true; button.textContent = "신청 접수 중…";
  notice.textContent = "신청 내용을 전송하고 있습니다.";
  try {
    const response = await fetch("/api/applications", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,requestId})});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "신청하지 못했습니다. 다시 시도해 주세요.");
    form.reset(); requestId = null; lastPayload = null;
    notice.textContent = "멤버십 신청이 접수되었습니다. 감사합니다.";
  } catch (error) { notice.textContent = error.message || "접수 결과를 확인하지 못했습니다. 다시 시도해 주세요."; }
  finally { busy = false; button.disabled = false; button.textContent = "멤버십 신청하기"; }
});
initialize();
