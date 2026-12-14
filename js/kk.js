"use strict";
const form = document.getElementById("membership-form");
const button = form.querySelector('button[type="submit"]');
const notice = document.getElementById("form-notice");
const fields = ["name", "phone", "email"].map(id => document.getElementById(id));
let ready = false, busy = false, requestId = null, lastPayload = null, privacyVersion = null;
fields.forEach(field => field.addEventListener("input", () => field.setCustomValidity("")));
form.noValidate=true;
async function initialize() {
  if (location.protocol === "file:") { notice.textContent = "Бұл алдын ала қарауға арналған нұсқа. Өтінімді тек сайтта жіберуге болады."; return; }
  try {
    const response = await fetch("/api/config");
    if (!response.ok) throw new Error();
    const config = await response.json();
    document.getElementById("privacy-operator").textContent = config.privacy.operator || "Нақталып жатыр";
    if(config.privacy.retention !== "신청 처리 완료 후 5년") {
      document.getElementById("privacy-retention").textContent="Нақталып жатыр";
      throw new Error();
    }
    if (!config.ready) throw new Error();
    privacyVersion = config.privacy.version;
    ready = true; button.disabled = false;
    notice.textContent = "Нысанды толтырып, «Өтінім беру» түймесін басыңыз.";
  } catch { notice.textContent = "Қазір өтінім қабылдау мүмкін емес. Бізге WhatsApp арқылы хабарласыңыз."; }
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!ready || busy) return;
  fields.forEach(field => { field.value = field.value.trim(); field.setCustomValidity(field.value ? "" : "Осы жолды толтырыңыз."); });
  const consent=document.getElementById('consent');
  consent.setCustomValidity(consent.checked?"":"Өтінім беру үшін келісіміңіз қажет.");
  if(!/^\+?[\d ()-]{7,30}$/.test(fields[1].value)) fields[1].setCustomValidity("Телефон нөміріңізді ел кодымен бірге енгізіңіз. Мысалы, +7 700 123 45 67.");
  if(fields[2].validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields[2].value)) fields[2].setCustomValidity("Электрондық пошта мекенжайыңызды енгізіңіз. Мысалы, name@example.com.");
  if (!form.reportValidity()) return;
  const [name, phone, email] = fields.map(field => field.value);
  const payload = { name, phone, email, consent: document.getElementById("consent").checked, website: document.getElementById("website").value, privacyVersion };
  const serialized = JSON.stringify(payload);
  if (!requestId || lastPayload !== serialized) { requestId = crypto.randomUUID(); lastPayload = serialized; }
  busy = true; button.disabled = true; button.textContent = "Жіберілуде…";
  notice.textContent = "Өтініміңіз жіберіліп жатыр.";
  try {
    const response = await fetch("/api/applications", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,requestId})});
    const result = await response.json();
    if (!response.ok) {notice.textContent=response.status===400?"Атыңызды, телефон нөміріңізді және электрондық пошта мекенжайыңызды тексеріңіз. Дербес деректерді өңдеуге келісім бергеніңізге көз жеткізіңіз. Қате қайталанса, бетті жаңартыңыз.":"Өтінімнің қабылданғанын растау мүмкін болмады. Деректерді өзгертпей, қайта жіберіп көріңіз.";return;}
    form.reset(); requestId = null; lastPayload = null;
    notice.textContent = "Рақмет! Өтініміңіз қабылданды.";
  } catch (error) { notice.textContent = "Өтінімнің қабылданғанын растау мүмкін болмады. Қайта жіберіп көріңіз."; }
  finally { busy = false; button.disabled = false; button.textContent = "Өтінім беру"; }
});
initialize();
