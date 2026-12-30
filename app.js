import * as THREE from "three";
import { CSS3DObject, CSS3DRenderer } from "/vendor/CSS3DRenderer.js";

const mount = document.querySelector("#scene");
const intro = document.querySelector("#intro");
const sphereVeil = document.querySelector("#sphere-veil");
const startButton = document.querySelector("#start-button");
const toast = document.querySelector("#toast");
const countNode = document.querySelector("#book-count strong");
const help = document.querySelector("#help");

const accountToggle = document.querySelector("#account-toggle");
const menuToggle = document.querySelector("#menu-toggle");
const adminOpenButton = document.querySelector("#admin-panel-open");
function removeOwnerOnlyMenu() {
  document.querySelector("#admin-test-link")?.remove();
  if (adminOpenButton) adminOpenButton.hidden = true;
  const overlay = document.querySelector("#admin-overlay");
  if (overlay) overlay.hidden = true;
}
function isOwnerAccount(user) {
  return !!user && Number(user.id) === 1
    && user.role === "admin"
    && String(user.login || "").trim().toLowerCase() === "vitya-pupkin";
}
async function refreshAccount(){
  try {
    const response = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("Session check failed");
    const data = await response.json();
    if (data.authenticated && data.user) {
      accountToggle.textContent = data.user.login;
      accountToggle.href = "#";
      accountToggle.setAttribute("aria-label", "Выйти из аккаунта " + data.user.login);
      const isOwner = isOwnerAccount(data.user);
      adminOpenButton.hidden = !isOwner;
      if (isOwner && !document.querySelector("#admin-test-link")) {
        const link = document.createElement("a");
        link.id = "admin-test-link"; link.className = "setting-row feedback-link";
        link.href = "/test"; link.innerHTML = "<span><strong>Тест версия</strong><small>Открыть экспериментальную версию</small></span><span aria-hidden='true'>↗</span>";
        settingsMenu.appendChild(link);
      } else if (!isOwner) {
        removeOwnerOnlyMenu();
      }
      accountToggle.onclick = async event => {
        event.preventDefault();
        removeOwnerOnlyMenu();
        const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
        if (!response.ok) throw new Error("Logout failed");
        location.reload();
      };
    } else {
      removeOwnerOnlyMenu();
      accountToggle.textContent = "Войти";
      accountToggle.href = "#account";
      accountToggle.removeAttribute("aria-label");
      accountToggle.onclick = null;
    }
  } catch {
    removeOwnerOnlyMenu();
    accountToggle.textContent = "Войти";
    accountToggle.href = "#account";
    accountToggle.removeAttribute("aria-label");
    accountToggle.onclick = null;
  }
}
refreshAccount();
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshAccount(); });
window.addEventListener("focus", refreshAccount);
const accountModal = document.querySelector("#account-modal");
const accountFrame = document.querySelector("#account-frame");
const accountModalClose = document.querySelector("#account-modal-close");
function openAccountModal(event){
  if(event) event.preventDefault();
  accountFrame.src = "/login?embed=1";
  accountModal.hidden = false;
  accountModalClose.focus();
}
function closeAccountModal(){
  accountModal.hidden = true;
  accountFrame.src = "about:blank";
}
accountToggle.addEventListener("click", event => {
  if(accountToggle.textContent === "Войти") openAccountModal(event);
});
accountModalClose.addEventListener("click", closeAccountModal);
accountModal.addEventListener("click", event => { if(event.target === accountModal) closeAccountModal(); });
document.addEventListener("keydown", event => { if(event.key === "Escape" && !accountModal.hidden) closeAccountModal(); });
window.addEventListener("message", event => {
  if(event.origin !== location.origin || event.data?.type !== "booksphere-auth") return;
  closeAccountModal();
  refreshAccount();
});
const settingsMenu = document.querySelector("#settings-menu");
const themeToggle = document.querySelector("#theme-toggle");
const audioBooksMode = document.querySelector("#audio-books-mode");
let audioBooksFilter = audioBooksMode.value;

// Menu interactions are initialized in index.html, independently of the 3D module.
// Owner-only UI is a convenience layer; every privileged operation is also checked by the Worker.
let ownerSessionValid = false;
let ownerSessionCheck = null;
const adminOverlay = document.querySelector("#admin-overlay");
function menusAreOpen() {
  return !settingsMenu.hidden || !adminOverlay.hidden || !spinWarning.hidden;
}
function syncMenuInteractionState() {
  const paused = menusAreOpen();
  document.querySelector("#app").classList.toggle("menu-interaction-paused", paused);
  if (paused) dragging = false;
}
const adminCloseButton = document.querySelector("#admin-close");
const adminSearch = document.querySelector("#admin-search");
const adminInfo = document.querySelector("#admin-info");
const adminHead = document.querySelector("#admin-table-head");
const adminBody = document.querySelector("#admin-table-body");
const adminPrev = document.querySelector("#admin-prev");
const adminNext = document.querySelector("#admin-next");
const adminNote = document.querySelector("#admin-note");
const adminRoleFilter = document.querySelector("#admin-role-filter");
const adminStatusFilter = document.querySelector("#admin-status-filter");
const adminGiftOpenFilter = document.querySelector("#admin-gift-open-filter");
const adminUserDetails = document.querySelector("#admin-user-details");
let adminTab = "users";
let adminPage = 1;
let adminLoadedPage = 1;
let adminPageLimit = 50;
let adminTotal = 0;
let adminItems = [];
let adminSearchTimer = 0;

const adminDialog = adminOverlay.querySelector(".admin-dialog");
function enhanceAdminSelect(select, options) {
  if (!select || select.dataset.customMenu === "true") return select;
  select.dataset.customMenu = "true";
  const wrap = document.createElement("div");
  wrap.className = "admin-select";
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "admin-select-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-label", select.getAttribute("aria-label") || "Выбрать значение");
  const arrow = document.createElement("span");
  arrow.className = "admin-select-arrow";
  arrow.textContent = "⌄";
  const label = document.createElement("span");
  label.className = "admin-select-label";
  trigger.append(label, arrow);
  const menu = document.createElement("div");
  menu.className = "admin-select-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;
  const buttons = [];
  const sync = () => {
    const current = options.find(option => option.value === select.value);
    label.textContent = current?.label || options[0]?.label || "Выбрать";
    for (const button of buttons) {
      const active = button.dataset.value === select.value;
      button.setAttribute("aria-selected", String(active));
      button.classList.toggle("selected", active);
    }
  };
  select.addEventListener("change", sync);
  for (const option of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-select-option";
    button.setAttribute("role", "option");
    button.dataset.value = option.value;
    button.textContent = option.label;
    button.addEventListener("click", () => {
      select.value = option.value;
      sync();
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      select.dispatchEvent(new Event("change", { bubbles: true }));
      trigger.focus();
    });
    buttons.push(button);
    menu.appendChild(button);
  }
  trigger.addEventListener("click", () => {
    const opening = menu.hidden;
    document.querySelectorAll(".admin-select-menu").forEach(other => {
      if (other !== menu) {
        other.hidden = true;
        other.previousElementSibling?.setAttribute("aria-expanded", "false");
      }
    });
    menu.hidden = !opening;
    trigger.setAttribute("aria-expanded", String(opening));
  });
  select.classList.add("admin-native-select");
  const parent = select.parentNode;
  if (parent) parent.insertBefore(wrap, select);
  wrap.append(trigger, menu);
  wrap.appendChild(select);
  sync();
  return select;
}
document.addEventListener("click", event => {
  if (event.target.closest(".admin-select")) return;
  document.querySelectorAll(".admin-select-menu:not([hidden])").forEach(menu => {
    menu.hidden = true;
    menu.previousElementSibling?.setAttribute("aria-expanded", "false");
  });
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  document.querySelectorAll(".admin-select-menu:not([hidden])").forEach(menu => {
    menu.hidden = true;
    menu.previousElementSibling?.setAttribute("aria-expanded", "false");
  });
});
enhanceAdminSelect(adminRoleFilter, [
  {value:"",label:"Все роли"},{value:"user",label:"Пользователь"},{value:"admin",label:"Администратор"}
]);
enhanceAdminSelect(adminStatusFilter, [
  {value:"",label:"Любой статус"},{value:"active",label:"Активен"},{value:"blocked",label:"Заблокирован"}
]);
enhanceAdminSelect(adminGiftOpenFilter, [
  {value:"",label:"Все подарки"},{value:"opened",label:"Открытые"},{value:"not_opened",label:"Не открытые"}
]);

function confirmAdminAction(title, message, confirmLabel = "Подтвердить") {
  return new Promise(resolve => {
    const layer = document.createElement("div");
    layer.className = "admin-confirm-layer";
    const card = document.createElement("section"); card.className = "admin-confirm-card"; card.setAttribute("role","dialog"); card.setAttribute("aria-modal","true");
    const heading = document.createElement("h3"); heading.textContent = title;
    const copy = document.createElement("p"); copy.textContent = message;
    const actions = document.createElement("div"); actions.className = "admin-confirm-actions";
    const cancel = document.createElement("button"); cancel.type = "button"; cancel.textContent = "Отмена";
    const accept = document.createElement("button"); accept.type = "button"; accept.className = "admin-confirm-accept"; accept.textContent = confirmLabel;
    actions.append(cancel, accept); card.append(heading, copy, actions); layer.appendChild(card);
    let settled = false; const finish = value => { if (settled) return; settled = true; layer.remove(); resolve(value); };
    cancel.addEventListener("click", () => finish(false)); accept.addEventListener("click", () => finish(true));
    layer.addEventListener("click", event => { if (event.target === layer) finish(false); });
    layer.addEventListener("keydown", event => { if (event.key === "Escape") { event.stopPropagation(); finish(false); } });
    adminDialog.appendChild(layer); cancel.focus();
  });
}
function setAdminFilterVisibility(select, visible) {
  if (!select) return;
  const control = select.parentElement?.classList.contains("admin-select") ? select.parentElement : select;
  control.hidden = !visible;
  control.style.display = visible ? "" : "none";
}
function clearAdminData() {
  adminItems = [];
  adminTotal = 0;
  adminHead?.replaceChildren();
  adminBody?.replaceChildren();
  if (adminInfo) adminInfo.textContent = "Данные не загружены.";
  if (adminNote) adminNote.textContent = "Доступ только владельцу сайта.";
  if (adminPrev) adminPrev.disabled = true;
  if (adminNext) adminNext.disabled = true;
  adminSearch?.value && (adminSearch.value = "");
  if(adminUserDetails){adminUserDetails.hidden=true;adminUserDetails.replaceChildren();}
  if(adminRoleFilter)adminRoleFilter.value="";if(adminStatusFilter)adminStatusFilter.value="";if(adminGiftOpenFilter)adminGiftOpenFilter.value="";
}
function revokeOwnerUi() {
  ownerSessionValid = false;
  if (adminOpenButton) adminOpenButton.hidden = true;
  if (adminOverlay) adminOverlay.hidden = true;
  clearTimeout(adminSearchTimer);
  clearAdminData();
  syncMenuInteractionState();
}
async function refreshOwnerSession() {
  if (ownerSessionCheck) return ownerSessionCheck;
  ownerSessionCheck = (async () => {
    try {
      const response = await fetch("/api/auth/session", {credentials: "same-origin", cache: "no-store"});
      const data = response.ok ? await response.json() : null;
      const user = data?.user;
      const valid = data?.authenticated === true
        && Number(user?.id) === 1
        && user?.role === "admin"
        && String(user?.login || "").trim().toLowerCase() === "vitya-pupkin";
      if (!valid) {
        revokeOwnerUi();
        return false;
      }
      ownerSessionValid = true;
      if (adminOpenButton) adminOpenButton.hidden = false;
      return true;
    } catch {
      revokeOwnerUi();
      return false;
    } finally {
      ownerSessionCheck = null;
    }
  })();
  return ownerSessionCheck;
}
function closeAdminPanel() {
  adminOverlay.hidden = true;
  clearAdminData();
  syncMenuInteractionState();
  if (!adminOpenButton?.hidden) adminOpenButton?.focus();
}
function renderAdminTable() {
  const isGifts = adminTab === "gifts";
  const tableElement = adminBody.closest("table");
  if (tableElement) tableElement.classList.toggle("admin-gifts-table", isGifts);
  const columns = isGifts ? [["row_number","№"],["id","ID подарка"],["event_id","ID открытия"],["recipient","Получатель"],["profile_slug","Профиль"],["code","Код"],["status","Статус"],["redeemed_by","Кто получил"],["redeemed_at","Дата получения"],["opened_at","Дата открытия"],["opened_by","Кто открыл"],["created_at","Создан"],["greeting","Поздравление"]] : [["row_number","№"],["id","ID"],["login","Логин"],["author_today_nickname","Author.Today"],["author_today_user_id","ID профиля"],["role","Роль"],["status","Статус"],["created_at","Создан"],["actions","Управление"]];
  adminHead.replaceChildren();
  const headerRow=document.createElement("tr");
  for(const [,label] of columns){const th=document.createElement("th");th.textContent=label;headerRow.appendChild(th);}
  adminHead.appendChild(headerRow);adminBody.replaceChildren();
  for(let rowIndex=0;rowIndex<adminItems.length;rowIndex++){
    const item=adminItems[rowIndex];
    const tr=document.createElement("tr");
    for(const [key] of columns){
      const td=document.createElement("td"),value=item[key];
      if(key==="row_number"){td.textContent=String((adminPage-1)*adminPageLimit+rowIndex+1);}else if(isGifts&&key==="code"){ td.textContent="Не хранится в открытом виде"; }else if(!isGifts&&key==="actions"){
        const details=document.createElement("button");details.type="button";details.textContent="Подробнее";details.addEventListener("click",()=>showAdminUserDetails(item.id));td.appendChild(details);
        if(Number(item.id)!==1){
          const role=document.createElement("select");role.setAttribute("aria-label","Роль аккаунта");
          for(const [v,label] of [["user","Пользователь"],["admin","Администратор"]]){const o=document.createElement("option");o.value=v;o.textContent=label;role.appendChild(o);}role.value=item.role;
          enhanceAdminSelect(role,[{value:"user",label:"Пользователь"},{value:"admin",label:"Администратор"}]);
          const status=document.createElement("select");status.setAttribute("aria-label","Статус аккаунта");
          for(const [v,label] of [["active","Активен"],["blocked","Заблокирован"]]){const o=document.createElement("option");o.value=v;o.textContent=label;status.appendChild(o);}status.value=item.status;
          enhanceAdminSelect(status,[{value:"active",label:"Активен"},{value:"blocked",label:"Заблокирован"}]);
          const save=document.createElement("button");save.type="button";save.className="admin-user-save";save.textContent="Сохранить";save.addEventListener("click",()=>updateAdminUser(item.id,role.value,status.value,save));
          const controls=document.createElement("div");controls.className="admin-user-controls";controls.append(role.parentElement,status.parentElement,save);
          td.append(document.createElement("br"),controls);
        }else{const owner=document.createElement("span");owner.textContent="Владелец · без изменений";td.appendChild(owner);}
      }else{
        td.textContent=value==null||value===""?"—":key==="role"&&value==="admin"?"Администратор":key==="role"&&value==="user"?"Пользователь":key==="status"&&value==="active"?"Активен":key==="status"&&value==="blocked"?"Заблокирован":key==="status"&&value==="redeemed"?"Получен":key==="status"&&value==="issued"?"Выдан":String(value);
      }
      tr.appendChild(td);
    }adminBody.appendChild(tr);
  }
  if(!adminItems.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=columns.length;td.className="admin-empty";td.textContent="Ничего не найдено.";tr.appendChild(td);adminBody.appendChild(tr);}
}
async function showAdminUserDetails(id){
  if(!ownerSessionValid)return;adminUserDetails.hidden=false;adminUserDetails.textContent="Загружаем карточку аккаунта…";
  try{
    const response=await fetch("/greeting?admin=users&userId="+encodeURIComponent(id),{credentials:"same-origin",cache:"no-store"}),data=await response.json();
    if(!response.ok)throw new Error(data.error||"Не удалось загрузить аккаунт.");
    const user=data.user;adminUserDetails.replaceChildren();const heading=document.createElement("strong");heading.textContent="Аккаунт: "+user.login;adminUserDetails.appendChild(heading);
    for(const [label,value] of [["ID",user.id],["Ник Author.Today",user.author_today_nickname],["ID профиля Author.Today",user.author_today_user_id],["Роль",user.role==="admin"?"Администратор":"Пользователь"],["Статус",user.status==="active"?"Активен":"Заблокирован"],["Создан",user.created_at],["Обновлён",user.updated_at]]){const p=document.createElement("p");p.textContent=label+": "+(value||"—");adminUserDetails.appendChild(p);}
    const close=document.createElement("button");close.type="button";close.textContent="Скрыть";close.addEventListener("click",()=>{adminUserDetails.hidden=true;adminUserDetails.replaceChildren();});adminUserDetails.appendChild(close);
  }catch(error){adminUserDetails.textContent=error.message||"Ошибка загрузки.";}
}
async function updateAdminUser(id,role,status,button){
  if(!ownerSessionValid)return;
  if(status==="blocked"&&!await confirmAdminAction("Заблокировать аккаунт?","Пользователь потеряет доступ, все его сессии будут завершены. Логин и ID Author.Today останутся зарезервированы."))return;
  button.disabled=true;
  try{
    const response=await fetch("/api/admin/users/update",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,role,status})}),data=await response.json();
    if(!response.ok)throw new Error(data.error||"Не удалось сохранить изменения.");
    await loadAdminData();adminInfo.textContent="Изменения сохранены.";if(!adminUserDetails.hidden)await showAdminUserDetails(id);
  }catch(error){adminInfo.textContent=error.message||"Ошибка сохранения.";button.disabled=false;}
}
async function loadAdminData() {
  if (!await refreshOwnerSession() || !ownerSessionValid || adminOverlay.hidden) {
    revokeOwnerUi();
    return;
  }
  adminInfo.textContent = "Загружаем данные…";
  adminPrev.disabled = true;
  adminNext.disabled = true;
  try {
    const params = new URLSearchParams({admin: adminTab, page: String(adminPage), q: adminSearch.value.trim()});
    if(adminTab==="users"){if(adminRoleFilter.value)params.set("role",adminRoleFilter.value);if(adminStatusFilter.value)params.set("status",adminStatusFilter.value);}
    if(adminTab==="gifts"&&adminGiftOpenFilter.value)params.set("opened",adminGiftOpenFilter.value);
    setAdminFilterVisibility(adminRoleFilter,adminTab==="users");setAdminFilterVisibility(adminStatusFilter,adminTab==="users");setAdminFilterVisibility(adminGiftOpenFilter,adminTab==="gifts");adminUserDetails.hidden=true;adminUserDetails.replaceChildren();
    const response = await fetch("/greeting?" + params.toString(), {credentials: "same-origin", cache: "no-store"});
    const data = await response.json();
    if (response.status === 401 || response.status === 403) {
      revokeOwnerUi();
      return;
    }
    if (!response.ok) throw new Error(data.error || "Не удалось загрузить данные.");
    if (!ownerSessionValid || adminOverlay.hidden) return;
    adminItems = Array.isArray(data.items) ? data.items : [];
    adminTotal = Number(data.total || 0);
    adminPageLimit = Number(data.limit || 50);
    adminLoadedPage = adminPage;
    renderAdminTable();
    const pages = Math.max(1, Math.ceil(adminTotal / adminPageLimit));
    adminInfo.textContent = (adminTab === "gifts" ? "Записей подарков: " + adminTotal + (Number.isFinite(data.redeemed) ? " · Получено: " + data.redeemed : "") : "Пользователей: " + adminTotal) + " · Страница " + adminPage + " из " + pages;
    adminPrev.disabled = adminPage <= 1;
    adminNext.disabled = adminPage * adminPageLimit >= adminTotal;
    adminNote.textContent = adminTab === "gifts"
      ? "Коды хранятся в виде хешей. Каждое открытие подарка отображается отдельной записью."
      : "Пароли и секретные данные аккаунтов не показываются.";
  } catch (error) {
    // Keep the last successfully loaded page and restore pagination controls after a failed request.
    adminPage = adminLoadedPage;
    adminInfo.textContent = (error.message || "Ошибка загрузки.") + " Можно повторить переход.";
    adminPrev.disabled = adminPage <= 1;
    adminNext.disabled = adminPage * adminPageLimit >= adminTotal;
    adminNote.textContent = "Не удалось загрузить страницу. Проверьте соединение и повторите попытку.";
  }
}
adminOpenButton?.addEventListener("click", async () => {
  if (!await refreshOwnerSession() || !ownerSessionValid) {
    revokeOwnerUi();
    return;
  }
  settingsMenu.hidden = true;
  menuToggle.setAttribute("aria-expanded", "false");
  adminOverlay.hidden = false;
  syncMenuInteractionState();
  adminTab = "users";
  adminPage = 1;
  adminSearch.value = "";
  adminSectionPicker.hidden = false;
  adminSectionContent.hidden = true;
  adminSectionPlaceholder.hidden = true;
  adminBack.hidden = true;
  document.querySelectorAll("[data-admin-tab]").forEach(button => button.classList.remove("active"));
  document.querySelector("#admin-title").textContent = "Администрирование";
  adminCloseButton.focus();
});
adminCloseButton?.addEventListener("click", closeAdminPanel);
adminOverlay?.addEventListener("click", event => { if (event.target === adminOverlay) closeAdminPanel(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && adminOverlay && !adminOverlay.hidden) closeAdminPanel();
});
document.querySelectorAll("[data-admin-tab]").forEach(button => button.addEventListener("click", () => {
  adminTab = button.dataset.adminTab;
  adminPage = 1;
  document.querySelectorAll("[data-admin-tab]").forEach(tab => tab.classList.toggle("active", tab === button));
  adminSectionPicker.hidden = true;
  adminSectionPlaceholder.hidden = true;
  adminSectionContent.hidden = false;
  adminBack.hidden = false;
  document.querySelector("#admin-title").textContent = adminTab === "gifts" ? "Подарки и промокоды" : "Пользователи";
  loadAdminData();
}));
adminRoleFilter?.addEventListener("change",()=>{adminPage=1;loadAdminData();});
adminStatusFilter?.addEventListener("change",()=>{adminPage=1;loadAdminData();});
adminGiftOpenFilter?.addEventListener("change",()=>{adminPage=1;loadAdminData();});
adminSearch?.addEventListener("input", () => {
  clearTimeout(adminSearchTimer);
  adminSearchTimer = setTimeout(() => { if (ownerSessionValid && !adminOverlay.hidden) { adminPage = 1; loadAdminData(); } }, 250);
});
adminPrev?.addEventListener("click", () => { if (adminPage > 1) { adminPage--; loadAdminData(); } });
adminNext?.addEventListener("click", () => { if (adminPage * adminPageLimit >= adminTotal) return; adminNext.disabled = true; adminPage++; loadAdminData(); });

// Revalidate on startup, when returning to the tab, and periodically while the page stays open.
refreshOwnerSession();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshOwnerSession();
});
window.addEventListener("focus", refreshOwnerSession);
setInterval(() => {
  if (!document.hidden) refreshOwnerSession();
}, 60 * 1000);

const adminSectionPicker = document.querySelector("#admin-section-picker");
const adminSectionContent = document.querySelector("#admin-section-content");
const adminSectionPlaceholder = document.querySelector("#admin-section-placeholder");
const adminBack = document.querySelector("#admin-back");
const adminPlaceholderTitle = document.querySelector("#admin-placeholder-title");
const adminPlaceholderCopy = document.querySelector("#admin-placeholder-copy");
const adminSectionDescriptions = {
  overview: ["Обзор", "Здесь позже появится сводка платформы BookSphere."],
  library: ["Библиотека", "Здесь позже появятся инструменты управления каталогом и произведениями."],
  activity: ["Активность", "Здесь позже появится журнал последних событий."],
  analytics: ["Аналитика", "Здесь позже появится статистика и динамика платформы."],
  system: ["Система", "Здесь позже появятся сведения о сервисах и состоянии сайта."],
  security: ["Безопасность", "Здесь позже появятся инструменты контроля доступа и журнал защиты."],
  settings: ["Настройки", "Здесь позже появятся параметры платформы."],
  "create-edit": ["Создание и редактирование", "Здесь позже появятся инструменты создания и редактирования материалов BookSphere."]
};
document.querySelectorAll("[data-admin-section]").forEach(button => button.addEventListener("click", () => {
  const section = button.dataset.adminSection;
  if (section === "users" || section === "gifts") {
    adminTab = section;
    adminPage = 1;
    adminSearch.value = "";
    adminSectionPicker.hidden = true;
    adminSectionPlaceholder.hidden = true;
    adminSectionContent.hidden = false;
    adminBack.hidden = false;
    document.querySelectorAll("[data-admin-tab]").forEach(tab => tab.classList.toggle("active", tab.dataset.adminTab === section));
    document.querySelector("#admin-title").textContent = section === "gifts" ? "Подарки и промокоды" : "Пользователи";
    loadAdminData();
    return;
  }
  const copy = adminSectionDescriptions[section];
  if (!copy) return;
  adminSectionPicker.hidden = true;
  adminSectionContent.hidden = true;
  adminSectionPlaceholder.hidden = false;
  adminBack.hidden = false;
  adminPlaceholderTitle.textContent = copy[0];
  adminPlaceholderCopy.textContent = copy[1];
  document.querySelector("#admin-title").textContent = copy[0];
}));
adminBack.addEventListener("click", () => {
  adminSectionPlaceholder.hidden = true;
  adminSectionContent.hidden = true;
  adminBack.hidden = true;
  adminSectionPicker.hidden = false;
  document.querySelector("#admin-title").textContent = "Администрирование";
});



const randomSpinToggle = document.querySelector("#random-spin-toggle");
// Быстрая раскрутка всегда выключена при открытии страницы.
let randomSpinEnabled = false;
randomSpinToggle.checked = false;

const spinWarning = document.createElement("div");
spinWarning.className = "spin-warning-overlay";
spinWarning.hidden = true;
spinWarning.innerHTML = `
  <section class="spin-warning-dialog" role="dialog" aria-modal="true" aria-labelledby="spin-warning-title" aria-describedby="spin-warning-copy">
    <div class="spin-warning-symbol" aria-hidden="true">!</div>
    <p class="spin-warning-eyebrow">ВАЖНО ДЛЯ ВАШЕГО САМОЧУВСТВИЯ</p>
    <h2 id="spin-warning-title">Быстрая раскрутка</h2>
    <div id="spin-warning-copy">
      <p>Интенсивное движение карточек может вызвать головокружение, тошноту, головную боль или зрительный дискомфорт.</p>
      <p>У людей с фоточувствительной эпилепсией некоторые визуальные эффекты могут спровоцировать приступ.</p>
      <p class="spin-warning-caution">Если у вас эпилепсия, фоточувствительность или неприятные ощущения от движения на экране, не включайте эту функцию.</p>
    </div>
    <div class="spin-warning-actions">
      <button type="button" class="spin-warning-cancel">Не включать</button>
      <button type="button" class="spin-warning-confirm">Я ознакомился(лась), включить</button>
    </div>
  </section>`;
document.querySelector("#app").appendChild(spinWarning);
const spinWarningCancel = spinWarning.querySelector(".spin-warning-cancel");
const spinWarningConfirm = spinWarning.querySelector(".spin-warning-confirm");

function closeSpinWarning() {
  spinWarning.hidden = true;
  randomSpinToggle.checked = false;
  randomSpinEnabled = false;
}
spinWarningCancel.addEventListener("click", closeSpinWarning);
spinWarningConfirm.addEventListener("click", () => {
  spinWarning.hidden = true;
  randomSpinEnabled = true;
  randomSpinToggle.checked = true;
  showToast("Быстрая раскрутка включена");
});
randomSpinToggle.addEventListener("change", () => {
  if (randomSpinToggle.checked) {
    randomSpinToggle.checked = false;
    randomSpinEnabled = false;
    spinWarning.hidden = false;
    spinWarningConfirm.focus();
    return;
  }
  randomSpinEnabled = false;
  showToast("Быстрая раскрутка отключена");
});

menuToggle.addEventListener("click", () => {
  const isOpening = settingsMenu.hidden;
  settingsMenu.hidden = !isOpening;
  menuToggle.setAttribute("aria-expanded", String(isOpening));
});

themeToggle.addEventListener("change", () => {
  document.body.classList.toggle("light-theme", themeToggle.checked);
});

const audioModeOptions = [...document.querySelectorAll("[data-audio-mode]")];
function syncAudioModeOptions() {
  audioModeOptions.forEach(button => {
    const active = button.dataset.audioMode === audioBooksFilter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
audioModeOptions.forEach(button => button.addEventListener("click", () => {
  audioBooksMode.value = button.dataset.audioMode;
  audioBooksMode.dispatchEvent(new Event("change", { bubbles: true }));
}));
audioBooksMode.addEventListener("change", () => {
  audioBooksFilter = audioBooksMode.value;
  syncAudioModeOptions();
  const messages = {
    exclude: "Будут попадаться только текстовые произведения",
    all: "Книги и аудиокниги могут попадаться",
    only: "Будут попадаться только аудиокниги"
  };
  showToast(messages[audioBooksFilter]);
});
syncAudioModeOptions();


const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x080b14, 0.012);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 0, 0);
camera.lookAt(0, 0, -1);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);
const cssRenderer = new CSS3DRenderer();
cssRenderer.setSize(innerWidth, innerHeight);
cssRenderer.domElement.style.position = 'absolute';
cssRenderer.domElement.style.inset = '0';
cssRenderer.domElement.style.pointerEvents = 'none';
cssRenderer.domElement.style.overflow = 'hidden';
mount.appendChild(cssRenderer.domElement);

const mainAmbient = new THREE.AmbientLight(0xffffff, 1.65);
scene.add(mainAmbient);
const glow = new THREE.PointLight(0xc5a77a, 22, 70);
glow.position.set(0, 0, 0);
scene.add(glow);

const world = new THREE.Group();
scene.add(world);

const starGeometry = new THREE.BufferGeometry();
const starPositions = [];
for (let i = 0; i < 900; i++) {
  const v = new THREE.Vector3(
    (Math.random() - 0.5) * 110,
    (Math.random() - 0.5) * 85,
    (Math.random() - 0.5) * 110
  );
  if (v.length() < 23) v.setLength(23 + Math.random() * 35);
  starPositions.push(v.x, v.y, v.z);
}
starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0x9eacc8, size: 0.075, transparent: true, opacity: 0.62, sizeAttenuation: true
}));
scene.add(stars);

const rings = [];
const clickable = [];
let orbitSpeedMultiplier = 1;
function createRoundedCardGeometry(width = 1.05, height = 1.48, radius = 0.075) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const geometry = new THREE.ShapeGeometry(shape, 8);
  // ShapeGeometry uses shape-space coordinates for UVs by default.
  // Remap them to the full 0..1 texture range so the artwork stays centered.
  const positions = geometry.attributes.position;
  const uvs = geometry.attributes.uv;
  for (let i = 0; i < positions.count; i++) {
    uvs.setXY(
      i,
      positions.getX(i) / width + 0.5,
      positions.getY(i) / height + 0.5
    );
  }
  uvs.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}
const sharedBookGeometry = createRoundedCardGeometry();
const sharedBookMaterials = Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({
  map: makeCoverTexture(i), roughness: 0.82, metalness: 0.02
}));
const viewedIds = new Set();
let replacementSerial = 1;
const MIN_WORK_ID = 1;
const MAX_WORK_ID = 1000000;
const AUTHOR_API_PROXY = "https://booksphere-api.booksphere-vitya.workers.dev";
let yaw = 0;
let pitch = 0;
let dragging = false;
let lastX = 0;
let lastY = 0;
let downX = 0;
let downY = 0;
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function makeCoverTexture(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");
  // Drawing coordinates below remain in the original 768×1080 design space.
  // Scale the context to fit the optimized 384×540 backing canvas.
  ctx.scale(0.5, 0.5);
  const palettes = [
    ["#173b5c", "#3986ad"], ["#48234f", "#a04f86"], ["#1d4937", "#4b9b69"],
    ["#263442", "#aebdca"], ["#4b2d1d", "#d06b32"], ["#541c32", "#e05268"]
  ];
  const colors = palettes[index % palettes.length];
  const gradient = ctx.createLinearGradient(0, 0, 768, 1080);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 768, 1080);
  // All cover ornament lines use the same solid near-black ink.
  ctx.strokeStyle = "rgba(5,8,14,1)";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.strokeRect(42, 42, 684, 996);
  ctx.beginPath();
  ctx.arc(384, 495, 219, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(384, 495, 171, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(245,235,215,.9)";
  ctx.font = "600 126px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", 384, 495);
  ctx.fillStyle = "rgba(245,235,215,.48)";
  ctx.font = "600 30px sans-serif";
  ctx.letterSpacing = "9px";
  ctx.fillText("BOOKSPHERE", 384, 930);
  drawFiligree(ctx, 384, 790, 0.72, "rgba(5,8,14,1)");
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

function makeNewYearCoverTexture() {
  const canvas = document.createElement("canvas"); canvas.width = 384; canvas.height = 540;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 384, 540);
  gradient.addColorStop(0, "#0c5546"); gradient.addColorStop(.55, "#123c38"); gradient.addColorStop(1, "#7b2638");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 384, 540);
  ctx.strokeStyle = "#e8c875"; ctx.lineWidth = 5; ctx.strokeRect(17, 17, 350, 506);
  ctx.strokeStyle = "rgba(255,235,185,.7)"; ctx.lineWidth = 2; ctx.strokeRect(29, 29, 326, 482);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffe8aa";
  ctx.font = "700 20px Georgia"; ctx.fillText("С НОВЫМ ГОДОМ", 192, 105);
  ctx.font = "76px Georgia"; ctx.fillText("✦", 192, 235);
  ctx.font = "54px Georgia"; ctx.fillText("❄  ✨  ❄", 192, 330);
  ctx.font = "700 15px Arial"; ctx.fillText("BOOKSPHERE · 2027", 192, 455);
  const texture = new THREE.CanvasTexture(canvas); texture.needsUpdate = true; texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); return texture;
}
const newYearFriendMaterial = new THREE.MeshStandardMaterial({ map: makeNewYearCoverTexture(), roughness: .72, metalness: .04 });

function addHolidayCardBorder(card) {
  if (!card || card.userData.holidayBorder) return;
  // Полностью отключаем обычное свечение на праздничной карточке.
  card.traverse(object => {
    if (object.name === "standard-card-edge-glow") object.visible = false;
  });
  const border = new THREE.Group();
  border.name = "holiday-card-border";
  border.position.z = 0.018;
  const makeRoundedLine = (width, height, radius, color, opacity) => {
    const shape = new THREE.Shape();
    const x = -width / 2, y = -height / 2;
    shape.moveTo(x + radius, y);
    shape.lineTo(x + width - radius, y);
    shape.quadraticCurveTo(x + width, y, x + width, y + radius);
    shape.lineTo(x + width, y + height - radius);
    shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    shape.lineTo(x + radius, y + height);
    shape.quadraticCurveTo(x, y + height, x, y + height - radius);
    shape.lineTo(x, y + radius);
    shape.quadraticCurveTo(x, y, x + radius, y);
    const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints(12)),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: true, toneMapped: false }));
    line.renderOrder = 8;
    return line;
  };
  border.add(makeRoundedLine(1.105, 1.535, 0.095, 0xe7c978, 0.96));
  const inner = makeRoundedLine(1.055, 1.485, 0.075, 0x8fc69a, 0.72);
  inner.position.z = 0.001;
  border.add(inner);
  const stemMaterial = new THREE.LineBasicMaterial({ color: 0x286b45, depthTest: true });
  const needleMaterial = new THREE.LineBasicMaterial({ color: 0x78a96f, depthTest: true });
  for (const side of [-1, 1]) {
    const stem = [];
    for (let j = 0; j <= 18; j++) {
      const t = j / 18;
      stem.push(new THREE.Vector3(side * (0.485 + 0.018 * Math.sin(t * Math.PI * 2)), -0.59 + t * 1.18, 0.003));
    }
    const trunk = new THREE.Line(new THREE.BufferGeometry().setFromPoints(stem), stemMaterial);
    trunk.renderOrder = 9;
    border.add(trunk);
    const branches = [];
    for (let j = 1; j < 18; j += 2) {
      const t = j / 18;
      const yy = -0.59 + t * 1.18;
      const xx = side * (0.485 + 0.018 * Math.sin(t * Math.PI * 2));
      for (const direction of [-1, 1]) {
        const bx = xx - side * 0.075, by = yy + direction * 0.045;
        branches.push(xx, yy, 0.004, bx, by, 0.004, bx, by, 0.004, bx - side * 0.035, by + direction * 0.035, 0.004);
      }
    }
    const needles = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(branches, 3)), needleMaterial);
    needles.renderOrder = 9;
    border.add(needles);
  }
  const berries = [];
  for (const side of [-1, 1]) for (const yy of [-0.43, -0.08, 0.27, 0.48]) berries.push(side * 0.49, yy, 0.008);
  const berryPoints = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(berries, 3)),
    new THREE.PointsMaterial({ color: 0xb83c48, size: 0.035, sizeAttenuation: true, depthTest: true }));
  berryPoints.renderOrder = 10;
  border.add(berryPoints);
  card.add(border);
  card.userData.holidayBorder = border;
}
function drawFiligree(ctx, x, y, scale = 1, color = "rgba(5,8,14,1)") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // A single dense, near-black stroke keeps the ornament dark rather than grey.
  ctx.strokeStyle = color;
  ctx.lineWidth = 5.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.bezierCurveTo(-112, -2, -112, -42, -76, -42);
  ctx.bezierCurveTo(-38, -42, -52, 24, -18, 18);
  ctx.bezierCurveTo(-4, 16, -6, -12, 0, -16);
  ctx.bezierCurveTo(6, -12, 4, 16, 18, 18);
  ctx.bezierCurveTo(52, 24, 38, -42, 76, -42);
  ctx.bezierCurveTo(112, -42, 112, -2, 150, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-174, 0);
  ctx.quadraticCurveTo(-198, -28, -214, 0);
  ctx.quadraticCurveTo(-198, 28, -174, 0);
  ctx.moveTo(174, 0);
  ctx.quadraticCurveTo(198, -28, 214, 0);
  ctx.quadraticCurveTo(198, 28, 174, 0);
  ctx.stroke();
  ctx.restore();
}

const mistColors = [0x3986ad, 0xa04f86, 0x4b9b69, 0xaebdca, 0xd06b32, 0xe05268];

function createBook(id, ringIndex, angle, slotIndex) {
  const materialIndex = Math.floor(Math.random() * sharedBookMaterials.length);
  const mesh = new THREE.Mesh(sharedBookGeometry, sharedBookMaterials[materialIndex]);
  // A restrained additive rim follows each card's own cover palette.
  const edgeGlow = new THREE.Mesh(
    sharedBookGeometry,
    new THREE.MeshBasicMaterial({
      color: mistColors[materialIndex],
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    })
  );
  edgeGlow.name = "standard-card-edge-glow";
  edgeGlow.scale.setScalar(1.035);
  edgeGlow.position.z = -0.006;
  mesh.add(edgeGlow);
  mesh.userData = { bookId: id, ringIndex, angle, slotIndex, mistColor: mistColors[materialIndex] };
  mesh.position.set(
    Math.cos(angle) * rings[ringIndex].radius,
    rings[ringIndex].height,
    Math.sin(angle) * rings[ringIndex].radius
  );
  mesh.lookAt(0, 0, 0);
  rings[ringIndex].group.add(mesh);
  clickable.push(mesh);
  rings[ringIndex].books.push(mesh);
}

function createRing({ sphere, sphereRadius, latitude, count, speed, phase }) {
  const height = Math.sin(latitude) * sphereRadius;
  const radius = Math.cos(latitude) * sphereRadius;
  const ringGroup = new THREE.Group();
  sphere.group.add(ringGroup);
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(160).map(p => new THREE.Vector3(p.x, height, p.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({
    color: 0x9eacc8, transparent: true, opacity: 0.13
  }));
  ringGroup.add(line);
  rings.push({ radius, height, speed, phase, books: [], group: ringGroup, sphereGroup: sphere.group });
  const index = rings.length - 1;
  for (let i = 0; i < count; i++) {
    createBook(`orbit-slot-${index}-${i}`, index, phase + i * Math.PI * 2 / count, i);
  }
}

const sphereConfigs = [
  { radius: 8.5, axis: new THREE.Vector3(0.12, 1, 0.18).normalize(), speed: 0.010, phase: 0.0 },
  { radius: 12.5, axis: new THREE.Vector3(0.82, 0.48, -0.31).normalize(), speed: -0.008, phase: 0.7 },
  { radius: 16.5, axis: new THREE.Vector3(-0.38, 0.62, 0.69).normalize(), speed: 0.006, phase: 1.4 },
  { radius: 20.5, axis: new THREE.Vector3(0.35, -0.28, 0.89).normalize(), speed: -0.005, phase: 2.1 }
];
// Twelve latitude rings per sphere. Polar rings are deliberately sparse: the nearest sphere has two reduced rings at each pole, and outer spheres have one. Freed cards are redistributed across less polar rings.
const latitudeBands = [-1.42, -1.2, -0.98, -0.72, -0.42, -0.14, 0.14, 0.42, 0.72, 0.98, 1.2, 1.42];
const countsBySphereAndBand = [
  [4, 4, 16, 18, 21, 22, 22, 21, 18, 16, 4, 4],
  [4, 14, 20, 23, 26, 28, 28, 26, 23, 20, 14, 4],
  [5, 17, 23, 28, 32, 34, 34, 32, 28, 23, 17, 5],
  [5, 19, 26, 33, 38, 40, 40, 38, 33, 26, 19, 5]
];
// Each orbit gets its own steady speed and direction. The tightest polar rings
// need a much stronger boost because their small radius makes motion hard to see.
function getRingSpeed(sphereIndex, bandIndex) {
  const pattern = [0.024, -0.029, 0.027, -0.032, 0.025, -0.030, 0.028, -0.026, 0.031, -0.027, 0.029, -0.025];
  const sphereOffset = [0, 0.003, -0.002, 0.004][sphereIndex];
  const polarBoost = (bandIndex === 0 || bandIndex === 11) ? 3.2
    : (bandIndex === 1 || bandIndex === 10) ? 2.4
    : 1;
  const direction = (sphereIndex + bandIndex) % 2 === 0 ? 1 : -1;
  return direction * (Math.abs(pattern[(bandIndex + sphereIndex * 3) % pattern.length]) + sphereOffset) * polarBoost;
}

sphereConfigs.forEach((config, sphereIndex) => {
  const group = new THREE.Group();
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), config.axis);
  group.rotateY(Math.random() * Math.PI * 2);
  world.add(group);
  const sphere = { ...config, group };
  latitudeBands.forEach((latitude, bandIndex) => {
    createRing({
      sphere,
      sphereRadius: config.radius,
      latitude,
      count: countsBySphereAndBand[sphereIndex][bandIndex],
      speed: getRingSpeed(sphereIndex, bandIndex),
      phase: Math.random() * Math.PI * 2
    });
  });
  sphere.group.userData.spinSpeed = config.speed;
});
for (const book of clickable) viewedIds.add(book.userData.bookId);

// Все 75 профилей друзей; два клона исключены из адресатов.
const NEW_YEAR_FRIENDS = [["koks19","https://author.today/u/koks19"],["Максим Коробов","https://author.today/u/brianrocsoe"],["Илья Узун","https://author.today/u/id29865244"],["Марк Чернов","https://author.today/u/mark_iv"],["Кочетков Василий","https://author.today/u/koochur61vlad"],["старый муму","https://author.today/u/dimalogvinenko"],["Kuroky","https://author.today/u/kurokidean"],["Даша Матвеева","https://author.today/u/da6a_mat"],["Тетяна Воробець","https://author.today/u/vorobectetana47"],["Мария Котляр","https://author.today/u/id3658744"],["Кристалл Клиссен","https://author.today/u/klissen"],["Лена Лист","https://author.today/u/lenalist"],["Алина Буква","https://author.today/u/chuzzlya"],["Анна Де Росс","https://author.today/u/annadeross_ra"],["Набирающий Популярность","https://author.today/u/subscribe"],["Филин Железяка","https://author.today/u/eon7777"],["Корвин Винтермор","https://author.today/u/wintermor"],["LandNessidh","https://author.today/u/landnessidh"],["Виктория Роа","https://author.today/u/vroa"],["Shampaniero_j","https://author.today/u/shampanierick"],["Солярис","https://author.today/u/solyris"],["Книжное измерение","https://author.today/u/liyamfantasy1980"],["Андрей Желябов","https://author.today/u/vdcore"],["Ржавый Кот","https://author.today/u/rzhavyikot"],["Катя Нуар","https://author.today/u/katyanuar"],["Дэйрит","https://author.today/u/vinogradovaz"],["Нора Ан","https://author.today/u/nora_an"],["PurpleSlime","https://author.today/u/purpleslime"],["Эйв","https://author.today/u/yumashevamadina"],["Вадим Николаев","https://author.today/u/v_nikolaev"],["Сметанкин Дмитрий","https://author.today/u/rdiclic"],["Дин Констаповски","https://author.today/u/konstapowski"],["Nick Fried","https://author.today/u/korneeva_ksyu"],["Stigma Abyss","https://author.today/u/stigma_abyss"],["Денис Лытарь","https://author.today/u/royalhell"],["Арис Вега","https://author.today/u/stepanisenkoekaterina"],["Люми","https://author.today/u/neurolumi"],["Архипов Иван Геннадьевич","https://author.today/u/superkot12071982"],["Ricardous","https://author.today/u/richard60"],["Тим Бурн","https://author.today/u/timburn"],["Михаил Отравин","https://author.today/u/hastwar"],["Константин Морозов","https://author.today/u/konstantinmorozov3"],["Anira Saif","https://author.today/u/u139anira"],["Случайный путешесвеник","https://author.today/u/opalihinakate"],["Anna Viaro","https://author.today/u/viaro"],["Cyan","https://author.today/u/lucky_cyan"],["Мэри Кин","https://author.today/u/weatherman700"],["Некто Спит","https://author.today/u/sarvaroff92"],["Шиза","https://author.today/u/dmitrijbaranov200"],["Владимир Иванов","https://author.today/u/woodelf"],["Олег Скримин","https://author.today/u/olegskrimin"],["Игра Мирами","https://author.today/u/linaglazneva"],["Алена Корф","https://author.today/u/alena_korf"],["Gwinn","https://author.today/u/gwinnark"],["Limonad","https://author.today/u/limonad"],["Al","https://author.today/u/bav9905890"],["Кобельник Александр Эдгарович","https://author.today/u/istinazakonymirozdaniya"],["Fkyual","https://author.today/u/slojnoigorvolobuev"],["Случайный поэт","https://author.today/u/randomthepoetnew"],["Случайный странник","https://author.today/u/master_opal"],["Княз","https://author.today/u/knyazik"],["Сергей Лисовой","https://author.today/u/dns_logo"],["Андрей Мохов","https://author.today/u/andymokhov"],["Ёлка","https://author.today/u/kochurova_vi"],["Миноваев Фарид","https://author.today/u/pav45"],["Пророк26","https://author.today/u/p2626"],["BAN","https://author.today/u/anatoliybn1"],["Факел","https://author.today/u/fakel21"],["Александр Василевский","https://author.today/u/vasilevszarevo"],["Рене Леблан","https://author.today/u/ele563"],["Ваня Котик","https://author.today/u/strophe23"],["Виликиан","https://author.today/u/yann2011"],["Nikki Milano","https://author.today/u/nikki_milano"],["РобинБобин","https://author.today/u/robinbobin797"],["Lavi","https://author.today/u/lavi_loveless"]].map(([name, url]) => ({ name, url }));
const NEW_YEAR_GREETINGS = [
  "Пусть новый год принесёт тебе вдохновение, радость и истории, которые захочется перечитывать!",
  "Желаю, чтобы впереди было больше счастливых открытий, тёплых встреч и смелых мечтаний!",
  "Пусть каждый день нового года будет наполнен добром, уютом и приятными сюрпризами!",
  "Желаю яркого года, творческих успехов и исполнения самых заветных желаний!",
  "Пусть удача сопровождает тебя, а рядом всегда будут хорошие люди и любимые истории!",
  "Пусть новый год подарит много поводов улыбаться, вдохновляться и гордиться собой!",
  "Желаю новых впечатлений, душевного тепла и прекрасных страниц в твоей истории!",
  "Пусть мечты становятся планами, планы — достижениями, а каждый день приносит радость!",
  "Желаю здоровья, спокойствия, творческой энергии и множества счастливых моментов!",
  "Пусть в новом году будет больше света, волшебства и приятных неожиданностей!"
];
function shuffleItems(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
// Два клона исключены из адресатов: остаются ровно 60 аккаунтов, включая оригинал.
const excludedCloneUrls = new Set([
  "https://author.today/u/randomthepoetnew",
  "https://author.today/u/opalihinakate"
]);
const eligibleNewYearFriends = NEW_YEAR_FRIENDS.filter(friend => !excludedCloneUrls.has(friend.url));
const friendGreetingArchive = shuffleItems(eligibleNewYearFriends).map((friend, index) => ({
  ...friend,
  greeting: friend.url === "https://author.today/u/master_opal"
    ? "С Новым годом, Случайный странник! Пусть новый год принесёт тебе вдохновение и удачу, а гурьба твоих Случайных клонов — Случайный поэт и Случайный путешесвеник — продолжает добавлять весёлой путаницы в книжное измерение!"
    : NEW_YEAR_GREETINGS[index % NEW_YEAR_GREETINGS.length]
}));


countNode.textContent = String(clickable.length);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const actionPanel = document.createElement("section");
actionPanel.className = "book-actions";
actionPanel.setAttribute("aria-live", "polite");
actionPanel.innerHTML = `
  <div class="book-actions-status" id="book-actions-status" hidden>Карточка выбрана</div>
  <div class="book-actions-buttons">
    <button type="button" id="primary-book-button">Выбрать</button>
    <button type="button" id="open-book-button" hidden disabled>Открыть книгу</button>
    <button type="button" id="close-book-button" hidden>Закрыть</button>
  </div>`;
document.querySelector("#app").appendChild(actionPanel);
const randomCardButton = document.createElement("button");
randomCardButton.type = "button";
randomCardButton.id = "random-card-button";
randomCardButton.className = "random-card-button";
randomCardButton.textContent = "Случайная карточка";
document.querySelector("#app").appendChild(randomCardButton);
const actionStatus = actionPanel.querySelector("#book-actions-status");
const primaryButton = actionPanel.querySelector("#primary-book-button");
let actionStage = "idle";
const openButton = actionPanel.querySelector("#open-book-button");
const closeButton = actionPanel.querySelector("#close-book-button");

let selectedBook = null;
let selectedRing = null;
let selectedWork = null;
let selectedWorkElement = null;
let selectedWorkObject = null;
let interactionBusy = false;

function setActionStage(stage, message) {
  actionPanel.classList.add("visible");
  actionStage = stage;
  actionStatus.textContent = message;
  primaryButton.hidden = stage === "revealed";
  primaryButton.textContent = stage === "arrived" ? "Перевернуть" : "Выбрать";
  primaryButton.disabled = stage === "flying" || (stage === "arrived" && !selectedWork);
  openButton.hidden = stage !== "revealed";
  closeButton.hidden = stage !== "selected" && stage !== "arrived" && stage !== "revealed";
  randomCardButton.hidden = true;
}

function hideActionPanel() {
  actionPanel.classList.remove("visible");
  if (selectedWorkObject?.parent) selectedWorkObject.parent.remove(selectedWorkObject);
  selectedWorkElement?.remove();
  selectedWorkElement = null;
  selectedWorkObject = null;
  selectedBook = null;
  selectedRing = null;
  selectedWork = null;
  actionStage = "idle";
  randomCardButton.hidden = false;
  randomCardButton.disabled = false;
}

function makeBackTexture(work) {
  const canvas = document.createElement("canvas");
  // Cap reverse-card texture scaling at 1.5× to keep GPU memory use bounded.
  const textureScale = Math.max(1, Math.min(1.5, renderer.capabilities.maxTextureSize / 540));
  canvas.width = 384 * textureScale;
  canvas.height = 540 * textureScale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Не удалось создать 2D-контекст текстуры оборотной стороны.");
  ctx.scale(textureScale, textureScale);
  const gradient = ctx.createLinearGradient(0, 0, 384, 540);
  gradient.addColorStop(0, "#26374b");
  gradient.addColorStop(1, "#101827");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 384, 540);
  ctx.strokeStyle = "rgba(225,205,170,.62)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(31, 7);
  ctx.lineTo(353, 7);
  ctx.quadraticCurveTo(377, 7, 377, 31);
  ctx.lineTo(377, 509);
  ctx.quadraticCurveTo(377, 533, 353, 533);
  ctx.lineTo(31, 533);
  ctx.quadraticCurveTo(7, 533, 7, 509);
  ctx.lineTo(7, 31);
  ctx.quadraticCurveTo(7, 7, 31, 7);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#e2c99f";
  ctx.font = "700 13px Arial, sans-serif";
  ctx.fillText("BOOKSPHERE", 192, 48);
  ctx.fillStyle = "rgba(217,189,145,.72)";
  ctx.font = "28px Georgia";
  ctx.fillText("✧  ·  ✧", 192, 91);
  const title = String(work.title || "Название произведения");
  ctx.fillStyle = "#fffaf0";
  ctx.font = "700 23px Georgia, serif";
  ctx.lineJoin = "round";
  wrapCanvasText(ctx, title, 192, 180, 310, 31, 5);
  ctx.fillStyle = "rgba(217,189,145,.72)";
  ctx.font = "34px Georgia";
  ctx.fillText("❧", 192, 365);
  ctx.fillStyle = "#e2c99f";
  ctx.font = "700 13px Arial, sans-serif";
  ctx.fillText("АВТОР", 192, 411);
  ctx.fillStyle = "#e1e6ef";
  ctx.font = "600 17px Arial, sans-serif";
  wrapCanvasText(ctx, (work.authors || []).join(", ") || "Автор не указан", 192, 442, 310, 22, 3);
  if (work.audioBook) {
    ctx.fillStyle = "#e2c99f";
    ctx.font = "700 12px Arial, sans-serif";
    ctx.fillText("ЧТЕЦ", 192, 500);
    ctx.fillStyle = "#e1e6ef";
    ctx.font = "600 14px Arial, sans-serif";
    wrapCanvasText(ctx, (work.narrators || []).join(", ") || "Не указан", 192, 522, 310, 17, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}


function makeFriendGreetingTexture(friend) {
  const canvas = document.createElement("canvas");
  const scale = Math.max(1, Math.min(4, Math.floor(renderer.capabilities.maxTextureSize / 540)));
  canvas.width = 384 * scale; canvas.height = 540 * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Не удалось создать 2D-контекст праздничной текстуры.");
  ctx.scale(scale, scale);
  const gradient = ctx.createLinearGradient(0, 0, 384, 540);
  gradient.addColorStop(0, "#0b463b"); gradient.addColorStop(.52, "#124b42"); gradient.addColorStop(1, "#641d32");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 384, 540);
  ctx.fillStyle = "rgba(255,232,174,.12)"; ctx.beginPath(); ctx.arc(192, 210, 145, 0, Math.PI*2); ctx.fill();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffe8aa"; ctx.font = "700 14px Arial"; ctx.fillText("✦ С НОВЫМ ГОДОМ ✦", 192, 55);
  ctx.font = "48px Georgia"; ctx.fillText("❄  ✨  ❄", 192, 126);
  ctx.fillStyle = "#fff8e9"; ctx.font = "700 24px Georgia";
  wrapCanvasText(ctx, friend.name, 192, 205, 320, 31, 3);
  const words = String(friend.greeting || "").trim().split(/\s+/).filter(Boolean);
  const maxWidth = 310, areaTop = 278, areaBottom = 438;
  let lines = [], fontSize = 18, lineHeight = 23;
  for (; fontSize >= 8; fontSize -= .5) {
    ctx.font = fontSize + "px Georgia";
    const candidate = []; let line = "";
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (line && ctx.measureText(test).width > maxWidth) { candidate.push(line); line = word; }
      else line = test;
    }
    if (line) candidate.push(line);
    const candidateLineHeight = Math.ceil(fontSize * 1.25);
    if (candidate.length * candidateLineHeight <= areaBottom - areaTop) {
      lines = candidate; lineHeight = candidateLineHeight; break;
    }
  }
  if (!lines.length) { ctx.font = "8px Georgia"; lineHeight = 10; lines = [String(friend.greeting || "")]; fontSize = 8; }
  ctx.fillStyle = "#f7dfad"; ctx.font = fontSize + "px Georgia";
  const blockHeight = lines.length * lineHeight;
  const firstBaseline = areaTop + (areaBottom - areaTop - blockHeight) / 2 + fontSize;
  lines.forEach((line, index) => ctx.fillText(line, 192, firstBaseline + index * lineHeight, maxWidth));
  ctx.fillStyle = "#ffe8aa"; ctx.font = "38px Georgia"; ctx.fillText("🎄", 192, 480);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); return texture;
}

function createWorkInfoObject(work) {
  const element = document.createElement("article");
  element.className = "book-reverse-card";
  const addText = (tag, className, value) => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = value;
    element.appendChild(node);
    return node;
  };
  addText("div", "book-reverse-brand", "BOOKSPHERE");
  addText("div", "book-reverse-ornament", "✧  ·  ✧");
  addText("h2", "book-reverse-title", work.title || "Название произведения");
  addText("div", "book-reverse-ornament book-reverse-ornament-middle", "❧");
  addText("div", "book-reverse-label", "АВТОР");
  addText("p", "book-reverse-value", (work.authors || []).join(", ") || "Автор не указан");
  if (work.audioBook) {
    addText("div", "book-reverse-label book-reverse-narrator-label", "ЧТЕЦ");
    addText("p", "book-reverse-value", (work.narrators || []).join(", ") || "Не указан в данных Author.Today");
  }
  selectedWorkElement = element;
  selectedWorkObject = new CSS3DObject(element);
  // Keep the HTML layer in the compositor from the start to avoid a costly
  // visibility/layout change while the card is edge-on.
  selectedWorkObject.element.style.opacity = "0";
  selectedWorkObject.element.style.willChange = "opacity, transform";
  selectedWorkObject.element.style.backfaceVisibility = "hidden";
  selectedWorkObject.element.style.webkitBackfaceVisibility = "hidden";
  selectedWorkObject.scale.set(0.001, 0.001, 0.001);
  selectedWorkObject.position.z = -0.004;
  selectedWorkObject.rotation.y = Math.PI;
  return selectedWorkObject;
}
function addBookSelectionHighlight(book) {
  if (book.userData.selectionHighlight) return;
  const shape = new THREE.Shape();
  const width = 1.09;
  const height = 1.52;
  const radius = 0.09;
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const points = shape.getPoints(120).map(point => new THREE.Vector3(point.x, point.y, 0.022));
  const outline = new THREE.Group();
  outline.name = book.userData.isNewYearCard ? "holiday-candy-cane-selection" : "standard-selection-outline";
  if (book.userData.isNewYearCard) {
    // Use equally spaced samples of the rounded-rectangle path and a dense
    // arc-length lookup. TubeGeometry then advances its UVs by equal distances
    // along the complete perimeter, rather than by uneven curve parameters.
    const spacedPoints = shape.getSpacedPoints(2048).map(point => new THREE.Vector3(point.x, point.y, 0.022));
    const path = new THREE.CatmullRomCurve3(spacedPoints, true, "centripetal");
    path.arcLengthDivisions = 8192;
    path.updateArcLengths();

    // 64 identical red bands and 64 identical white gaps. The half-band
    // offset makes the texture seamless where the closed tube joins itself.
    const stripeCanvas = document.createElement("canvas");
    stripeCanvas.width = 2048;
    stripeCanvas.height = 64;
    const stripeContext = stripeCanvas.getContext("2d");
    stripeContext.fillStyle = "#fff7ed";
    stripeContext.fillRect(0, 0, stripeCanvas.width, stripeCanvas.height);
    stripeContext.fillStyle = "#c92838";
    const bandWidth = 16;
    const period = bandWidth * 2;
    const bandCount = stripeCanvas.width / period;
    for (let index = 0; index < bandCount; index++) {
      stripeContext.fillRect(bandWidth / 2 + index * period, 0, bandWidth, stripeCanvas.height);
    }
    const stripeTexture = new THREE.CanvasTexture(stripeCanvas);
    stripeTexture.colorSpace = THREE.SRGBColorSpace;
    stripeTexture.wrapS = THREE.ClampToEdgeWrapping;
    stripeTexture.wrapT = THREE.ClampToEdgeWrapping;
    // Avoid mipmap averaging that can visually merge neighboring bands.
    stripeTexture.generateMipmaps = false;
    stripeTexture.minFilter = THREE.LinearFilter;
    stripeTexture.magFilter = THREE.LinearFilter;
    stripeTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const candyGeometry = new THREE.TubeGeometry(path, 4096, 0.025, 8, true);
    const candyTube = new THREE.Mesh(
      candyGeometry,
      new THREE.MeshBasicMaterial({ map: stripeTexture, depthTest: true, toneMapped: false })
    );
    outline.add(candyTube);
  } else {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: 0xffd58a,
      transparent: true,
      opacity: 1,
      depthTest: false,
      toneMapped: false
    });
    outline.add(new THREE.LineLoop(geometry, material));
  }
  outline.position.z = 0;
  outline.renderOrder = 10;
  book.add(outline);
  book.userData.selectionHighlight = outline;
}

function removeBookSelectionHighlight(book) {
  const outline = book?.userData.selectionHighlight;
  if (!outline) return;
  book.remove(outline);
  outline.traverse(object => {
    object.geometry?.dispose();
    if (Array.isArray(object.material)) object.material.forEach(material => { material.map?.dispose(); material.dispose(); });
    else if (object.material) { object.material.map?.dispose(); object.material.dispose(); }
  });
  delete book.userData.selectionHighlight;
}

function pickBook(event) {
  if (menusAreOpen()) return;
  // Пока карточка только выделена, разрешаем заменить выбор другим нажатием.
  // После запуска подбора или переворота блокируем переключение до завершения действия.
  if (interactionBusy || (selectedBook && actionStage !== "selected")) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickable, false);
  if (!hits.length) return;
  const nextBook = hits[0].object;
  if (nextBook === selectedBook) return;
  if (selectedBook) removeBookSelectionHighlight(selectedBook);
  selectedBook = nextBook;
  addBookSelectionHighlight(selectedBook);
  selectedRing = rings[selectedBook.userData.ringIndex];
  selectedWork = null;
  primaryButton.disabled = false;
  setActionStage("selected", "Карточка готова к выбору");
}

function getNextDemoId() {
  return `orbit-replacement-${replacementSerial++}`;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    let last = lines[maxLines - 1];
    while (last.length && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = last.trimEnd() + "…";
  }
  lines.forEach((value, index) => ctx.fillText(value, x, y + index * lineHeight));
}

// Pick random work IDs directly. No catalogue/search endpoint is used.
// Each candidate is checked through the individual work-details endpoint,
// and age-restricted or unavailable works are rejected.
const activeAuthorRequests = new Set();

async function requestAuthorApi(url) {
  const controller = new AbortController();
  activeAuthorRequests.add(controller);
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      mode: "cors",
      cache: "no-store",
      signal: controller.signal
    });
    const body = await response.text();
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      if (!response.ok) {
        const error = new Error("Author.Today API: HTTP " + response.status + "; ответ не JSON. Возможно, API или прокси отклонил запрос.");
        error.status = response.status;
        throw error;
      }
      throw new Error(`Прокси вернул не JSON (HTTP ${response.status}, Content-Type: ${response.headers.get("content-type") || "не указан"}). Возможно, Author.Today показал страницу защиты вместо данных API.`);
    }
    if (!response.ok) {
      const detail = payload?.message || payload?.error || payload?.title || "";
      const error = new Error("Author.Today API: HTTP " + response.status + (detail ? " — " + String(detail).slice(0, 180) : ""));
      error.status = response.status;
      error.isRestrictedWork = response.status === 403 &&
        /friend|subscriber|subscription|private|доступ к произведению|для друзей|для подписчиков|закрыт для чтения|ограничен для чтения/i.test(String(detail));
      throw error;
    }
    return payload;
  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error("Запрос к прокси Author.Today превысил 7 секунд.");
      timeoutError.isTimeout = true;
      throw timeoutError;
    }
    if (!error.status && !/Прокси вернул не JSON/.test(error.message || "")) {
      throw new Error(`Не удалось связаться с Cloudflare Worker. Проверь доступность прокси и CORS. Детали: ${error.message || error}`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    activeAuthorRequests.delete(controller);
  }
}

function unwrapWork(payload) {
  let current = payload;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    if (current.id || current.workId || current.title || current.name) return current;
    current = current.work || current.details || current.data || current.result;
  }
  return current && typeof current === "object" ? current : null;
}

function isAgeRestricted(item) {
  const flags = [
    item.adultOnly, item.isAdultOnly, item.isAdult, item.adult,
    item.containsAdultContent, item.is18Plus, item.ageRestricted
  ];
  if (flags.some(value => value === true || value === 1 || value === "true")) return true;
  const labels = [item.ageLimit, item.ageRating, item.rating, item.restriction]
    .filter(value => value !== undefined && value !== null)
    .map(value => String(value).toLowerCase());
  return labels.some(value => /(^|\D)(18|21)(\+|\s|$)|adult|эрот|18\s*\+/.test(value));
}

function isAudioBook(item) {
  // Only explicit audio flags or dedicated type/format fields count.
  // Do not scan descriptions, tags, or arbitrary text: a text book may
  // mention an audiobook without actually having an audio version.
  // Fail closed: only dedicated audiobook flags or explicit media-format
  // fields count. Generic "isAudio", "type", "kind", descriptions and tags
  // are not reliable proof that this work has an audiobook edition.
  // Author.Today marks actual audiobook works with format 2 / "Audiobook".
  // "hasAudioVersion" and "audioAvailable" may describe a text edition
  // that links to a separate audiobook ID, so they must not pass this filter.
  const audioFlagKeys = /^(isAudioBook|audioBook|audiobook)$/i;
  const typeKeys = /^(format|workFormat|mediaType|contentType)$/i;
  const positiveFlag = value =>
    value === true || value === 1 ||
    (typeof value === "string" && /^(true|1|yes|available|да|есть)$/i.test(value.trim()));
  const audioLabel = value =>
    value === 2 ||
    (typeof value === "string" && (/^(2|audiobook)$/i.test(value.trim()) ||
      /аудиокниг|аудиоверси|audio.?book/i.test(value.trim())));
  const seen = new Set();
  const stack = [{ value: item, depth: 0 }];
  while (stack.length) {
    const { value, depth } = stack.pop();
    if (!value || typeof value !== "object" || seen.has(value) || depth > 3) continue;
    seen.add(value);
    for (const [key, field] of Object.entries(value)) {
      if (audioFlagKeys.test(key) && positiveFlag(field)) return true;
      if (typeKeys.test(key) && audioLabel(field)) return true;
      if (field && typeof field === "object") stack.push({ value: field, depth: depth + 1 });
    }
  }
  return false;
}

function normalizeWork(item, expectedId) {
  if (!item || typeof item !== "object" || isAgeRestricted(item)) return null;
  const audioBook = isAudioBook(item);
  const id = Number(item.id ?? item.workId ?? item.workID ?? expectedId);
  if (!Number.isSafeInteger(id) || id <= 0 || id !== expectedId) return null;

  if (item.isDraft === true || item.draft === true || item.isPublished === false ||
      item.isPublic === false || item.isAvailable === false || item.deleted === true) return null;

  const authorsList = Array.isArray(item.authors) ? item.authors : [];
  const cleanPersonName = value => {
    if (typeof value !== "string") return null;
    const name = value.trim();
    if (!name || /^\d+$/.test(name) || /^https?:\/\//i.test(name)) return null;
    return name;
  };
  const uniqueNames = values => values.map(cleanPersonName)
    .filter((value, index, all) => value && all.indexOf(value) === index);
  const publicAuthors = uniqueNames([
    item.authorFIO, item.coAuthorFIO,
    item.authorDisplayName, item.coAuthorDisplayName,
    item.authorPseudonym, item.coAuthorPseudonym,
    ...authorsList.map(author => typeof author === "string"
      ? author
      : author?.fio || author?.fullName || author?.displayName ||
        author?.name || author?.pseudonym || author?.nickName ||
        author?.nickname)
  ]);
  // Only fall back to profile usernames when no public name is available.
  const authors = publicAuthors.length ? publicAuthors : uniqueNames([
    ...authorsList.map(author => typeof author === "object"
      ? author?.userName || author?.username
      : null),
    item.authorUserName, item.authorUsername,
    item.coAuthorUserName, item.coAuthorUsername
  ]);

  // Author.Today may expose audiobook performers under different property names
  // (narrators/readers/voice actors/performers). Search nested metadata too.
  // Narrator details may be plain text or an object without any Author.Today account.
  // Look for descriptive performer fields, not only linked user/profile fields.
  const narratorKey = /narrat|reader|voice|perform|speaker|recit|диктор|чтец|озвуч|исполнител|чита[етю]/i;
  const extractPeople = (value, depth = 0, seen = new Set()) => {
    if (depth > 5 || value == null) return [];
    if (typeof value === "string" || typeof value === "number") return [String(value)];
    if (Array.isArray(value)) return value.flatMap(entry => extractPeople(entry, depth + 1, seen));
    if (typeof value !== "object" || seen.has(value)) return [];
    seen.add(value);
    const names = [];
    const nameFields = ["fio", "fullName", "full_name", "displayName", "name", "pseudonym", "nickName", "nickname", "userName", "username", "readerName", "narratorName", "performerName", "voiceName", "speakerName", "firstName", "lastName", "label", "value", "text"];
    for (const key of nameFields) {
      if (typeof value[key] === "string" || typeof value[key] === "number") {
        const part = String(value[key]).trim();
        if (part) names.push(part);
      }
    }
    if (names.length) {
      const first = typeof value.firstName === "string" ? value.firstName.trim() : "";
      const last = typeof value.lastName === "string" ? value.lastName.trim() : "";
      if (first && last) return [first + " " + last];
      return names;
    }
    return Object.values(value).flatMap(entry => extractPeople(entry, depth + 1, seen));
  };
  const narrators = uniqueNames((function collectNarrators(root) {
    const found = [];
    const visited = new Set();
    const scan = (value, depth = 0) => {
      if (!value || typeof value !== "object" || depth > 5 || visited.has(value)) return;
      visited.add(value);
      for (const [key, field] of Object.entries(value)) {
        if (narratorKey.test(key)) found.push(...extractPeople(field));
        if (field && typeof field === "object") scan(field, depth + 1);
      }
    };
    scan(root);
    return found;
  })(item));

  const title = item.title || item.name;
  if (typeof title !== "string" || !title.trim()) return null;
  return {
    id,
    title: title.trim(),
    authors: authors.length ? authors : [item.authorFIO || "Автор не указан"],
    audioBook,
    narrators,
    url: `https://author.today/${audioBook ? "audiobook" : "work"}/${id}`
  };
}

async function requestWorkById(id) {
  const payload = await requestAuthorApi(`${AUTHOR_API_PROXY}/work/${id}/details`);
  return normalizeWork(unwrapWork(payload), id);
}

async function requestAudiobookCatalogPage(page) {
  const payload = await requestAuthorApi(`${AUTHOR_API_PROXY}/audiobooks?page=${page}`);
  if (!Array.isArray(payload?.ids) || !payload.ids.length) {
    throw new Error("Каталог Author.Today не вернул ID аудиокниг.");
  }
  return {
    ids: payload.ids.map(Number).filter(id => Number.isSafeInteger(id) && id > 0),
    lastPage: Math.max(1, Math.min(400, Number(payload.lastPage) || 1))
  };
}

async function resolveRandomAudiobook() {
  const firstPage = await requestAudiobookCatalogPage(1);
  const lastPage = firstPage.lastPage;
  const triedPages = new Set();
  const triedIds = new Set();
  const maxPageChecks = Math.min(lastPage, 16);

  while (triedPages.size < maxPageChecks) {
    const available = [];
    for (let n = 1; n <= lastPage; n++) if (!triedPages.has(n)) available.push(n);
    const page = available[Math.floor(Math.random() * available.length)];
    triedPages.add(page);

    let catalog;
    try {
      catalog = page === 1 ? firstPage : await requestAudiobookCatalogPage(page);
    } catch (error) {
      if (error.status === 404 || error.isTimeout) continue;
      throw error;
    }

    const ids = catalog.ids.slice().sort(() => Math.random() - 0.5);
    for (const id of ids) {
      if (triedIds.has(id) || viewedIds.has(id)) continue;
      triedIds.add(id);
      try {
        const work = await requestWorkById(id);
        if (!work) continue;
        // The dedicated /audiobook/{id} catalogue entry is authoritative:
        // details endpoints may omit the format flag for audio editions.
        work.audioBook = true;
        work.url = `https://author.today/audiobook/${id}`;
        viewedIds.add(work.id);
        return work;
      } catch (error) {
        if (error.status === 404 || error.isRestrictedWork || error.isTimeout) continue;
        throw error;
      }
    }
  }

  throw new Error("Не удалось найти доступную аудиокнигу в каталоге. Попробуй ещё раз.");
}

function matchesAudioBooksMode(work) {
  if (audioBooksFilter === "exclude") return !work.audioBook;
  if (audioBooksFilter === "only") return work.audioBook;
  return true;
}

async function resolveRandomWork() {
  if (audioBooksFilter === "only") return resolveRandomAudiobook();

  const MAX_ATTEMPTS = 160;
  const BATCH_SIZE = 8;
  const tried = new Set();

  while (tried.size < MAX_ATTEMPTS) {
    const candidates = [];
    while (candidates.length < BATCH_SIZE && tried.size < MAX_ATTEMPTS) {
      const id = MIN_WORK_ID + Math.floor(Math.random() * (MAX_WORK_ID - MIN_WORK_ID + 1));
      if (tried.has(id)) continue;
      tried.add(id);
      candidates.push(id);
    }

    // Process responses as they arrive; one slow request cannot block a match.
    const pending = new Map(candidates.map(id => [
      id,
      requestWorkById(id).then(
        work => ({ id, work }),
        error => ({ id, error })
      )
    ]));

    while (pending.size) {
      const result = await Promise.race(pending.values());
      pending.delete(result.id);

      if (result.error) {
        const error = result.error;
        // Skip missing, restricted and timed-out candidates. Surface other
        // API/proxy failures instead of silently hiding them.
        if (error.status !== 404 && !error.isRestrictedWork && !error.isTimeout) {
          for (const controller of activeAuthorRequests) controller.abort();
          console.warn(`BookSphere: не удалось проверить ID ${result.id}`, error);
          throw error;
        }
        continue;
      }

      const work = result.work;
      if (work && matchesAudioBooksMode(work) && !viewedIds.has(work.id)) {
        viewedIds.add(work.id);
        // Stop the remaining checks once a suitable work has been found.
        for (const controller of activeAuthorRequests) controller.abort();
        return work;
      }
    }
  }
  throw new Error(`${MAX_ATTEMPTS} случайных ID не дали подходящего произведения. Возможно, диапазон ID слишком разрежен или выбранный режим сильно ограничивает подбор. Попробуй ещё раз.`);
}

// Let the selected card clear its orbit slot before the replacement appears.
function animateReplacementCard(book) {
  book.material = book.material.clone();
  book.material.transparent = true;
  book.material.opacity = 0;
  book.material.depthWrite = false;
  book.scale.setScalar(0.001);

  const delay = 520;
  const duration = 820;
  const startedAt = performance.now() + delay;

  function reveal(now) {
    if (!book.parent) {
      book.material.dispose();
      return;
    }
    if (now < startedAt) {
      requestAnimationFrame(reveal);
      return;
    }

    const progress = Math.min(1, (now - startedAt) / duration);
    // A soft overshoot gives the card a small, deliberate "materialising" pop.
    const eased = 1 - Math.pow(1 - progress, 3);
    const pop = progress < 1
      ? 1 + Math.sin(progress * Math.PI) * 0.16
      : 1;
    const scale = Math.max(0.001, eased * pop);
    book.scale.setScalar(scale);
    book.material.opacity = eased;
    if (!book.userData.mistStarted && progress > 0.02) {
      book.userData.mistStarted = true;
      animateCardMist(book);
    }

    if (progress < 1) requestAnimationFrame(reveal);
    else {
      book.scale.setScalar(1);
      book.material.opacity = 1;
      book.material.depthWrite = true;
    }
  }

  requestAnimationFrame(reveal);
}

function animateCardMist(book) {
  const particleCount = 42;
  const positions = new Float32Array(particleCount * 3);
  const velocities = [];
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 0.48;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.62;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
    velocities.push({
      x: (Math.random() - 0.5) * 0.72,
      y: 0.22 + Math.random() * 0.62,
      z: (Math.random() - 0.5) * 0.42
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: book.userData.mistColor || 0x687d9c,
    size: 0.22,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending
  });
  const mist = new THREE.Points(geometry, material);
  mist.position.copy(book.position);
  book.parent.add(mist);

  const startedAt = performance.now();
  const duration = 1350;
  function drift(now) {
    if (!mist.parent) return;
    const progress = Math.min(1, (now - startedAt) / duration);
    const currentPositions = geometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      const velocity = velocities[i];
      currentPositions[i * 3] += velocity.x * 0.016;
      currentPositions[i * 3 + 1] += velocity.y * 0.016;
      currentPositions[i * 3 + 2] += velocity.z * 0.016;
    }
    geometry.attributes.position.needsUpdate = true;
    material.opacity = 0.52 * (1 - progress) * (1 - progress);
    material.size = 0.16 + progress * 0.15;
    if (progress < 1) requestAnimationFrame(drift);
    else {
      mist.parent.remove(mist);
      geometry.dispose();
      material.dispose();
    }
  }
  requestAnimationFrame(drift);
}

function chooseSelectedBook() {
  if (menusAreOpen() || !selectedBook || interactionBusy) return;
  interactionBusy = true;
  primaryButton.disabled = true;
  selectedWork = null;
  let flightArrived = false;
  let workLoadError = false;
  const book = selectedBook;
  const ring = selectedRing;
  const slot = book.userData.slotIndex;
  const ringIndex = book.userData.ringIndex;

  const worldPosition = new THREE.Vector3();
  const worldQuaternion = new THREE.Quaternion();
  const worldScale = new THREE.Vector3();
  book.updateWorldMatrix(true, false);
  book.getWorldPosition(worldPosition);
  book.getWorldQuaternion(worldQuaternion);
  book.getWorldScale(worldScale);

  const bookIndex = ring.books.indexOf(book);
  if (bookIndex !== -1) ring.books.splice(bookIndex, 1);
  const clickableIndex = clickable.indexOf(book);
  if (clickableIndex !== -1) clickable.splice(clickableIndex, 1);
  ring.group.remove(book);

  // A fresh card takes the exact same orbit slot while the selected card flies forward.
  const replacement = getNextDemoId();
  createBook(replacement, ringIndex, book.userData.angle, slot);
  const newBook = ring.books[ring.books.length - 1];
  newBook.userData.slotIndex = slot;
  animateReplacementCard(newBook);

  scene.add(book);
  book.position.copy(worldPosition);
  book.quaternion.copy(camera.quaternion);
  book.scale.set(1.72, 1.72, 1.72);
  book.material = book.material.clone();
  book.material.side = THREE.DoubleSide;

  const friendCard = book.userData.friendCard || null;
  setActionStage("flying", friendCard ? "Готовим новогоднее поздравление…" : "Подбираем случайное произведение…");
  const targetDirection = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const targetPosition = camera.position.clone().add(targetDirection.multiplyScalar(3.5));
  const startPosition = book.position.clone();
  const startQuaternion = book.quaternion.clone();
  const startTime = performance.now();
  const duration = 950;

  const workPromise = friendCard
    ? Promise.resolve({ id: null, title: `С Новым годом, ${friendCard.name}!`, authors: [friendCard.name], url: friendCard.url, friendCard })
    : resolveRandomWork();
  function fly(now) {
    const raw = Math.min(1, (now - startTime) / duration);
    const t = 1 - Math.pow(1 - raw, 3);
    book.position.lerpVectors(startPosition, targetPosition, t);
    book.quaternion.slerpQuaternions(startQuaternion, camera.quaternion, t);
    if (raw < 1) requestAnimationFrame(fly);
    else {
      book.position.copy(targetPosition);
      flightArrived = true;
      setActionStage("arrived", workLoadError
        ? "Не удалось подготовить оборот карточки. Закройте её и попробуйте снова."
        : (selectedWork
          ? (selectedWork.friendCard ? "Новогоднее поздравление готово — переверните карточку" : "Произведение готово — переверните карточку")
          : (book.userData.friendCard ? "Карточка перед вами — готовим поздравление" : "Карточка перед вами — загружаем данные произведения")));
      primaryButton.disabled = !selectedWork || workLoadError;
      interactionBusy = false;
    }
  }
  requestAnimationFrame(fly);

  workPromise.then(work => {
    // Prepare the complete reverse side before marking the work as ready.
    const backTexture = friendCard ? makeFriendGreetingTexture(friendCard) : makeBackTexture(work);
    const backMaterial = new THREE.MeshBasicMaterial({ map: backTexture, side: THREE.FrontSide });
    book.userData.preloadedBackTexture?.dispose();
    book.userData.preloadedBackMaterial?.dispose();
    book.userData.preloadedBackTexture = backTexture;
    book.userData.preloadedBackMaterial = backMaterial;
    workLoadError = false;
    selectedWork = work;
    if (flightArrived) {
      actionStatus.textContent = friendCard ? "Новогоднее поздравление готово — переверните карточку" : "Произведение готово — переверните карточку";
      primaryButton.disabled = false;
    }
  }).catch(error => {
    console.error("BookSphere randomizer error:", error);
    // Keep the card usable even if the work lookup or rich texture preparation fails.
    try {
      const fallbackPixels = new Uint8Array([
        28, 42, 61, 255, 38, 55, 77, 255,
        38, 55, 77, 255, 28, 42, 61, 255
      ]);
      const fallbackTexture = new THREE.DataTexture(fallbackPixels, 2, 2, THREE.RGBAFormat);
      fallbackTexture.colorSpace = THREE.SRGBColorSpace;
      fallbackTexture.needsUpdate = true;
      const fallbackMaterial = new THREE.MeshBasicMaterial({ map: fallbackTexture, side: THREE.FrontSide });
      book.userData.preloadedBackTexture?.dispose();
      book.userData.preloadedBackMaterial?.dispose();
      book.userData.preloadedBackTexture = fallbackTexture;
      book.userData.preloadedBackMaterial = fallbackMaterial;
      selectedWork = { id: null, title: "Произведение", authors: [], url: null };
      workLoadError = false;
      actionStatus.textContent = "Данные произведения недоступны, но карточку можно перевернуть.";
      if (flightArrived) primaryButton.disabled = false;
    } catch (fallbackError) {
      console.error("BookSphere fallback texture error:", fallbackError);
      selectedWork = null;
      workLoadError = true;
      actionStatus.textContent = "Не удалось подготовить карточку. Попробуйте обновить страницу.";
      if (flightArrived) primaryButton.disabled = true;
    }
    if (flightArrived) interactionBusy = false;
  });
  selectedBook = book;
  selectedRing = null;
}

function flipSelectedBook() {
  if (menusAreOpen() || !selectedBook || !selectedWork || interactionBusy) return;
  removeBookSelectionHighlight(selectedBook);
  interactionBusy = true;
  primaryButton.disabled = true;
  const book = selectedBook;
  // A DOM element is attached to the same 3D card and follows its flip.
  const backTexture = book.userData.preloadedBackTexture;
  const backMaterial = book.userData.preloadedBackMaterial;
  if (!backTexture || !backMaterial) {
    interactionBusy = false;
    primaryButton.disabled = false;
    showToast("Текстура обратной стороны ещё загружается. Попробуйте через секунду.");
    return;
  }
  const reverseSide = new THREE.Mesh(sharedBookGeometry, backMaterial);
  reverseSide.position.z = -0.003;
  reverseSide.rotation.y = Math.PI;
  // Для новогодних карточек на обороте используем праздничную рамку,
  // а не стандартное свечение обычной карточки.
  const isHolidayCard = Boolean(book.userData.isNewYearCard || book.userData.friendCard);
  if (isHolidayCard) {
    addHolidayCardBorder(reverseSide);
  } else {
    const reverseEdgeGlow = new THREE.Mesh(
      sharedBookGeometry,
      new THREE.MeshBasicMaterial({
        color: book.userData.mistColor || 0x687d9c,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      })
    );
    reverseEdgeGlow.scale.setScalar(1.035);
    reverseEdgeGlow.position.z = -0.006;
    reverseSide.add(reverseEdgeGlow);
  }
  book.add(reverseSide);
  book.userData.reverseSide = reverseSide;

  const startQuaternion = book.quaternion.clone();
  const flipQuaternion = startQuaternion.clone().multiply(
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
  );
  const startTime = performance.now();
  const duration = 700;
  function flip(now) {
    const raw = Math.min(1, (now - startTime) / duration);
    const t = raw * raw * (3 - 2 * raw);
    book.quaternion.slerpQuaternions(startQuaternion, flipQuaternion, t);
    if (raw < 1) requestAnimationFrame(flip);
    else {
      book.quaternion.copy(flipQuaternion);
      const isFriendGreeting = Boolean(selectedWork?.friendCard);
      actionPanel.classList.toggle("is-new-year-greeting", isFriendGreeting);
      setActionStage("revealed", isFriendGreeting ? `С Новым годом, ${selectedWork.friendCard.name}!` : "Случайная книга Author.Today");
      openButton.textContent = isFriendGreeting ? "Открыть профиль" : "Открыть книгу";
      openButton.disabled = !selectedWork.url;
      openButton.title = isFriendGreeting ? "Открыть профиль друга на Author.Today" : "Открыть произведение на Author.Today";
      interactionBusy = false;
    }
  }
  requestAnimationFrame(flip);
}

async function chooseRandomCard() {
  if (menusAreOpen() || interactionBusy || selectedBook || actionStage !== "idle" || !clickable.length) return;
  randomCardButton.disabled = true;
  interactionBusy = true;

  if (randomSpinEnabled) {
    showToast("Карты ускоряются…");
    orbitSpeedMultiplier = 16;
    await new Promise(resolve => setTimeout(resolve, 1750));
  }

  orbitSpeedMultiplier = 1;
  const candidates = clickable.filter(book => book.parent && book.visible);
  if (!candidates.length) {
    interactionBusy = false;
    randomCardButton.disabled = false;
    return;
  }

  const book = candidates[Math.floor(Math.random() * candidates.length)];
  selectedBook = book;
  selectedRing = rings[book.userData.ringIndex];
  selectedWork = null;
  addBookSelectionHighlight(book);
  interactionBusy = false;
  setActionStage("selected", "Случайная карточка выбрана");
  chooseSelectedBook();
}

randomCardButton.addEventListener("click", chooseRandomCard);

primaryButton.addEventListener("click", () => {
  if (actionStage === "selected") chooseSelectedBook();
  else if (actionStage === "arrived") flipSelectedBook();
});
openButton.addEventListener("click", () => {
  if (selectedWork?.url) window.open(selectedWork.url, "_blank", "noopener,noreferrer");
});

closeButton.addEventListener("click", () => {
  if (interactionBusy) return;
  if (actionStage === "selected") {
    removeBookSelectionHighlight(selectedBook);
    hideActionPanel();
    return;
  }
  if (selectedBook) {
    scene.remove(selectedBook);
    const reverseSide = selectedBook.userData.reverseSide;
    if (reverseSide) {
      selectedBook.remove(reverseSide);
      reverseSide.material?.dispose();
    }
    selectedBook.userData.preloadedBackMaterial?.dispose();
    selectedBook.userData.preloadedBackTexture?.dispose();
    // Cover textures are shared by orbit cards, so dispose only the cloned material.
    selectedBook.material?.dispose();
  }
  hideActionPanel();
});


let holidayRoomMode=false,holidayRoom=null,holidayGifts=[],activeGreetingCard=null,holidayRoomSavedCamera=null,holidayOrbitAngle=0,holidayOrbitHeight=5.8,holidayPointerMoved=false;
const roomCodeInput=document.querySelector("#secret-room-code"),roomCodeButton=document.querySelector("#secret-room-enter"),roomLoading=document.querySelector("#room-loading"),roomControls=document.querySelector("#room-controls"),roomExitButton=document.querySelector("#room-exit"),roomHint=document.querySelector("#room-hint");
function roomMaterial(color){return new THREE.MeshStandardMaterial({color,roughness:.78});}
function roomBox(g,size,pos,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.position.set(...pos);g.add(m);return m;}
function greetingTexture(f){
 const c=document.createElement("canvas");c.width=768;c.height=1080;
 const x=c.getContext("2d"),gr=x.createLinearGradient(0,0,768,1080);
 gr.addColorStop(0,"#0b463b");gr.addColorStop(.55,"#174b43");gr.addColorStop(1,"#641d32");
 x.fillStyle=gr;x.fillRect(0,0,768,1080);x.strokeStyle="#f4d99b";x.lineWidth=12;x.strokeRect(28,28,712,1024);
 x.textAlign="center";x.fillStyle="#ffe8aa";x.font="bold 42px Georgia";x.fillText("✦ С НОВЫМ ГОДОМ ✦",384,145);
 x.font="100px Georgia";x.fillText("❄  ✨  ❄",384,285);
 x.fillStyle="#fff8e9";x.font="bold 54px Georgia";wrapCanvasText(x,f.name,384,430,620,68,3);
 // Fit every word of the greeting into the available area; never truncate with an ellipsis.
 const words=String(f.greeting||"").trim().split(/\s+/).filter(Boolean);
 const maxWidth=600,areaTop=575,areaBottom=875;
 let greetingLines=[],fontSize=36,lineHeight=44;
 for(;fontSize>=18;fontSize--){
  x.font=fontSize+"px Georgia";const candidate=[];let line="";
  for(const word of words){
   const test=line?line+" "+word:word;
   if(line&&x.measureText(test).width>maxWidth){candidate.push(line);line=word;}else line=test;
  }
  if(line)candidate.push(line);
  const candidateLineHeight=Math.ceil(fontSize*1.28);
  if(candidate.length*candidateLineHeight<=areaBottom-areaTop){greetingLines=candidate;lineHeight=candidateLineHeight;break;}
 }
 if(!greetingLines.length){x.font="18px Georgia";lineHeight=23;greetingLines=[String(f.greeting||"")];}
 x.fillStyle="#f7dfad";x.font=fontSize+"px Georgia";
 const blockHeight=greetingLines.length*lineHeight;
 const firstBaseline=areaTop+(areaBottom-areaTop-blockHeight)/2+fontSize;
 greetingLines.forEach((line,index)=>x.fillText(line,384,firstBaseline+index*lineHeight,maxWidth));
 x.fillStyle="#ffe8aa";x.font="100px Georgia";x.fillText("🎄",384,930);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
async function loadDecoratedFir(){
 const modelUrl="https://tevy.dev/models/christmas-tree/v1/lod0.glb";
 const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder}]=await Promise.all([
  import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js"),
  import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/KTX2Loader.js"),
  import("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/meshopt_decoder.module.js")
 ]);
 const ktx2=new KTX2Loader();
 ktx2.setTranscoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/");
 ktx2.detectSupport(renderer);
 const loader=new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
 try{
  const gltf=await loader.loadAsync(modelUrl);
  const model=gltf.scene;
  model.name="Tevy-CC0-Decorated-Christmas-Tree";
  const bounds=new THREE.Box3().setFromObject(model);
  const size=bounds.getSize(new THREE.Vector3());
  const scale=(7.8*2)/Math.max(size.y,.001);
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  const fitted=new THREE.Box3().setFromObject(model);
  const center=fitted.getCenter(new THREE.Vector3());
  model.position.x-=center.x;
  model.position.y-=fitted.min.y;
  model.position.z-=center.z;
  model.traverse(object=>{
   if(!object.isMesh)return;
   object.castShadow=true;
   object.receiveShadow=true;
   if(object.material){
    const materials=Array.isArray(object.material)?object.material:[object.material];
    materials.forEach(material=>{material.needsUpdate=true;});
   }
  });
  return model;
 }finally{
  ktx2.dispose();
 }
}
async function buildHolidayRoom(){
 const g=new THREE.Group();g.name="single-floating-gift";
 const friend=null;
 const gift=new THREE.Group();gift.position.set(0,3.3,0);
 const boxMat=new THREE.MeshPhysicalMaterial({color:0x8f172c,roughness:.3,metalness:.04,clearcoat:.32,clearcoatRoughness:.24});
 const lidMat=new THREE.MeshPhysicalMaterial({color:0x9e2034,roughness:.28,clearcoat:.38,clearcoatRoughness:.2});
 const ribbonMat=new THREE.MeshPhysicalMaterial({color:0xd7ad58,roughness:.24,metalness:.48,clearcoat:.65,clearcoatRoughness:.18});
 const ribbonEdgeMat=new THREE.MeshStandardMaterial({color:0xf4dfad,roughness:.32,metalness:.25});
 function roundedGiftPart(w,h,d,r,mat){
  const sh=new THREE.Shape();
  sh.moveTo(-w/2+r,-h/2);sh.lineTo(w/2-r,-h/2);sh.absarc(w/2-r,-h/2+r,r,-Math.PI/2,0,false);
  sh.lineTo(w/2,h/2-r);sh.absarc(w/2-r,h/2-r,r,0,Math.PI/2,false);
  sh.lineTo(-w/2+r,h/2);sh.absarc(-w/2+r,h/2-r,r,Math.PI/2,Math.PI,false);
  sh.lineTo(-w/2,-h/2+r);sh.absarc(-w/2+r,-h/2+r,r,Math.PI,Math.PI*1.5,false);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:d,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.025,bevelThickness:.025,curveSegments:8});
  geo.translate(0,0,-d/2);
  const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
 }
 const body=roundedGiftPart(2.2,1.8,1.8,.09,boxMat);gift.add(body);
 const lid=roundedGiftPart(2.32,.28,1.92,.07,lidMat);lid.position.y=.98;gift.add(lid);
 // Широкая атласная лента огибает коробку и крышку.
 const frontBand=new THREE.Mesh(new THREE.BoxGeometry(.24,1.84,.035),ribbonMat);frontBand.position.set(0,0,.925);gift.add(frontBand);
 const backBand=frontBand.clone();backBand.position.z=-.925;gift.add(backBand);
 const topBand=new THREE.Mesh(new THREE.BoxGeometry(2.34,.035,.24),ribbonMat);topBand.position.y=1.145;gift.add(topBand);
 const sideBand=new THREE.Mesh(new THREE.BoxGeometry(.035,1.84,1.84),ribbonMat);sideBand.position.x=1.105;gift.add(sideBand);
 const sideBand2=sideBand.clone();sideBand2.position.x=-1.105;gift.add(sideBand2);
 // Объёмный бант из двух петель, узла и свисающих концов.
 const loopGeo=new THREE.TorusGeometry(.29,.075,12,40);
 const leftLoop=new THREE.Mesh(loopGeo,ribbonMat);leftLoop.position.set(-.24,1.34,0);leftLoop.scale.set(1.15,.72,.72);leftLoop.rotation.z=-.28;gift.add(leftLoop);
 const rightLoop=leftLoop.clone();rightLoop.position.x=.24;rightLoop.rotation.z=.28;gift.add(rightLoop);
 const knot=new THREE.Mesh(new THREE.SphereGeometry(.13,20,16),ribbonMat);knot.position.set(0,1.34,.04);knot.scale.set(1,.85,.8);gift.add(knot);
 const tailGeo=new THREE.BoxGeometry(.17,.48,.055);
 const tail1=new THREE.Mesh(tailGeo,ribbonMat);tail1.position.set(-.14,1.03,.13);tail1.rotation.z=-.3;gift.add(tail1);
 const tail2=tail1.clone();tail2.position.x=.14;tail2.rotation.z=.3;gift.add(tail2);
 const tag=new THREE.Mesh(new THREE.BoxGeometry(.36,.48,.025),ribbonEdgeMat);tag.position.set(.72,.62,.94);tag.rotation.z=-.16;gift.add(tag);
 const tagHole=new THREE.Mesh(new THREE.TorusGeometry(.035,.012,8,16),ribbonMat);tagHole.position.set(.72,.79,.963);gift.add(tagHole);
 gift.userData={friend:null,opened:false,checking:false};
 g.add(new THREE.HemisphereLight(0xffe9d0,0x34202a,1.45));
 const keyLight=new THREE.DirectionalLight(0xffe1b8,2.1);keyLight.position.set(-3,5,6);g.add(keyLight);
 const fillLight=new THREE.DirectionalLight(0xb9cfff,.7);fillLight.position.set(4,1,-4);g.add(fillLight);
 g.add(gift);holidayGifts.push(gift);
 return g;
}
function disposeRoom(g){g.traverse(o=>{o.geometry?.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{m.map?.dispose();m.dispose();});}});}
function showRoomGreeting(gift){const f=gift.userData.friend;if(activeGreetingCard){holidayRoom.remove(activeGreetingCard);disposeRoom(activeGreetingCard);}const card=new THREE.Mesh(sharedBookGeometry,new THREE.MeshBasicMaterial({map:makeFriendGreetingTexture(f),side:THREE.DoubleSide}));card.userData.isNewYearCard=true;card.scale.setScalar(2.23);addHolidayCardBorder(card);addBookSelectionHighlight(card);card.position.copy(gift.position);card.position.y+=1.2;card.quaternion.copy(camera.quaternion);holidayRoom.add(card);activeGreetingCard=card;const from=card.position.clone(),viewDirection=new THREE.Vector3();camera.getWorldDirection(viewDirection);const to=camera.position.clone().addScaledVector(viewDirection,4.6),start=performance.now();function fly(now){if(!card.parent)return;const p=Math.min(1,(now-start)/850),v=1-Math.pow(1-p,3);card.position.lerpVectors(from,to,v);card.quaternion.copy(camera.quaternion);if(p<1)requestAnimationFrame(fly);}requestAnimationFrame(fly);roomHint.textContent="Поздравление для "+f.name+".";}
let pendingHolidayGift=null;
const giftCodeOverlay=document.createElement("div");
giftCodeOverlay.className="gift-code-overlay";
giftCodeOverlay.hidden=true;
giftCodeOverlay.innerHTML=`
  <section class="gift-code-dialog" role="dialog" aria-modal="true" aria-labelledby="gift-code-title">
    <button class="gift-code-close" type="button" aria-label="Закрыть">×</button>
    <div class="gift-code-ornament" aria-hidden="true">✦</div>
    <p class="gift-code-eyebrow">ЛИЧНОЕ ПОЗДРАВЛЕНИЕ</p>
    <h2 id="gift-code-title">Открой свой подарок</h2>
    
    <form class="gift-code-form">
      <input class="gift-code-input" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ТВОЙ КОД" aria-label="Персональный код" required>
      <p class="gift-code-error" role="alert" aria-live="polite"></p>
      <button class="gift-code-submit" type="submit">Открыть поздравление <span aria-hidden="true">✧</span></button>
    </form>
  </section>`;
document.body.appendChild(giftCodeOverlay);
const giftCodeForm=giftCodeOverlay.querySelector(".gift-code-form");
const giftCodeInput=giftCodeOverlay.querySelector(".gift-code-input");
const giftCodeError=giftCodeOverlay.querySelector(".gift-code-error");
const giftCodeSubmit=giftCodeOverlay.querySelector(".gift-code-submit");
function closeGiftCodeModal(){
  giftCodeOverlay.hidden=true;
  if(pendingHolidayGift)pendingHolidayGift.userData.checking=false;
  pendingHolidayGift=null;
  giftCodeForm.reset();
  giftCodeError.textContent="";
  giftCodeSubmit.disabled=false;
  giftCodeSubmit.textContent="Открыть поздравление ✧";
}
giftCodeOverlay.querySelector(".gift-code-close").addEventListener("click",closeGiftCodeModal);
giftCodeOverlay.addEventListener("click",e=>{if(e.target===giftCodeOverlay)closeGiftCodeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!giftCodeOverlay.hidden)closeGiftCodeModal();});
function animateHolidayGiftOpen(gift){
  gift.userData.checking=false;
  gift.userData.opened=true;
  const from=gift.position.clone(),start=performance.now();
  gift.traverse(v=>{if(v.material){v.material=v.material.clone();v.material.transparent=true;}});
  function opening(now){
    if(!gift.parent)return;
    const p=Math.min(1,(now-start)/420);
    gift.position.y=from.y+p;
    gift.scale.setScalar(1-p*.72);
    gift.traverse(v=>{if(v.material&&"opacity"in v.material)v.material.opacity=1-p;});
    if(p<1)requestAnimationFrame(opening);
    else{
      gift.visible=false;gift.scale.setScalar(1);gift.position.copy(from);
      gift.traverse(v=>{if(v.material&&"opacity"in v.material)v.material.opacity=1;});
      showRoomGreeting({position:from,userData:{friend:gift.userData.friend}});
    }
  }
  requestAnimationFrame(opening);
}
giftCodeForm.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!pendingHolidayGift)return;
  const gift=pendingHolidayGift;
  const normalizedCode=giftCodeInput.value.replace(/[^a-z0-9]/gi,"").toUpperCase();
  if(normalizedCode.length!==12){
    giftCodeError.textContent="Код должен содержать ровно 12 символов.";
    giftCodeInput.focus();
    return;
  }
  giftCodeSubmit.disabled=true;
  giftCodeSubmit.textContent="Проверяем код…";
  giftCodeError.textContent="";
  try{
    const response=await fetch("/greeting?code="+encodeURIComponent(normalizedCode),{credentials:"same-origin",headers:{Accept:"application/json"},cache:"no-store"});
    const result=await response.json();
    if(pendingHolidayGift!==gift)return;
    if(!response.ok||!result?.name||!result?.greeting)throw new Error("Invalid code");
    gift.userData.friend=result;
    giftCodeOverlay.hidden=true;
    pendingHolidayGift=null;
    giftCodeForm.reset();
    animateHolidayGiftOpen(gift);
  }catch(error){
    if(pendingHolidayGift!==gift)return;
    giftCodeError.textContent="Код не подошёл. Проверь его и попробуй ещё раз.";
    giftCodeSubmit.disabled=false;
    giftCodeSubmit.textContent="Открыть поздравление ✧";
    giftCodeInput.focus();
  }
});
async function pickHolidayGift(ev){
  if(!holidayRoomMode||!holidayRoom)return;
  const r=renderer.domElement.getBoundingClientRect();
  pointer.x=((ev.clientX-r.left)/r.width)*2-1;
  pointer.y=-((ev.clientY-r.top)/r.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const gifts=holidayGifts.filter(g=>g.parent===holidayRoom);
  const hits=raycaster.intersectObjects(activeGreetingCard?[activeGreetingCard,...gifts]:gifts,true);
  if(!hits.length)return;
  let o=hits[0].object;
  if(activeGreetingCard&&o===activeGreetingCard){
    holidayRoom.remove(activeGreetingCard);disposeRoom(activeGreetingCard);activeGreetingCard=null;
    const gift=holidayGifts[0];
    if(gift){gift.visible=true;gift.userData.friend=null;gift.userData.opened=false;gift.userData.checking=false;gift.scale.setScalar(1);}
    roomHint.textContent="Нажми на подарок и введи свой код.";
    return;
  }
  while(o.parent&&o.parent!==holidayRoom)o=o.parent;
  const gift=o;
  if(gift.userData.opened||gift.userData.checking)return;
  gift.userData.checking=true;
  pendingHolidayGift=gift;
  giftCodeOverlay.hidden=false;
  giftCodeInput.value="";
  giftCodeError.textContent="";
  giftCodeSubmit.disabled=false;
  giftCodeSubmit.textContent="Открыть поздравление ✧";
  requestAnimationFrame(()=>giftCodeInput.focus());
}
async function enterHolidayRoom(){if(holidayRoomMode)return;holidayRoomMode=true;mainAmbient.visible=false;glow.visible=false;holidayRoomSavedCamera={position:camera.position.clone(),quaternion:camera.quaternion.clone(),yaw,pitch};world.visible=false;stars.visible=false;holidayGifts=[];activeGreetingCard=null;roomHint.textContent="Один подарок.";try{holidayRoom=await buildHolidayRoom();if(!holidayRoomMode){disposeRoom(holidayRoom);return;}scene.add(holidayRoom);holidayOrbitAngle=0;holidayOrbitHeight=5.8;camera.position.set(0,4.4,10);camera.lookAt(0,3.8,0);document.body.classList.add("holiday-room-mode");roomControls.hidden=false;roomLoading.hidden=true;roomHint.textContent="Нажми на подарок и введи свой код.";}catch(error){console.error("BookSphere holiday tree load error:",error);holidayRoomMode=false;mainAmbient.visible=true;glow.visible=true;world.visible=true;stars.visible=true;roomLoading.hidden=true;roomControls.hidden=true;if(holidayRoomSavedCamera){camera.position.copy(holidayRoomSavedCamera.position);camera.quaternion.copy(holidayRoomSavedCamera.quaternion);yaw=holidayRoomSavedCamera.yaw;pitch=holidayRoomSavedCamera.pitch;holidayRoomSavedCamera=null;}showToast("Не удалось загрузить ёлку. Проверь подключение и попробуй ещё раз.");}}
function exitHolidayRoom(){if(!holidayRoomMode)return;holidayRoomMode=false;mainAmbient.visible=true;glow.visible=true;if(holidayRoom){scene.remove(holidayRoom);disposeRoom(holidayRoom);holidayRoom=null;}holidayGifts=[];activeGreetingCard=null;world.visible=true;stars.visible=true;if(holidayRoomSavedCamera){camera.position.copy(holidayRoomSavedCamera.position);camera.quaternion.copy(holidayRoomSavedCamera.quaternion);yaw=holidayRoomSavedCamera.yaw;pitch=holidayRoomSavedCamera.pitch;holidayRoomSavedCamera=null;}document.body.classList.remove("holiday-room-mode");roomControls.hidden=true;}
roomCodeButton.addEventListener("click",()=>{if(roomCodeInput.value!=="New Year"){showToast("Код не подошёл. Попробуй ещё раз.");roomCodeInput.focus();return;}settingsMenu.hidden=true;menuToggle.setAttribute("aria-expanded","false");roomLoading.hidden=false;roomLoading.querySelector("span").textContent="Готовим подарок…";setTimeout(()=>enterHolidayRoom(),250);});
const settingsHeading=document.querySelector(".settings-menu-heading"),secretRoomSetting=document.querySelector("#secret-room-setting");let secretHeadingClicks=0,secretHeadingTimer;settingsHeading.addEventListener("click",()=>{secretHeadingClicks++;clearTimeout(secretHeadingTimer);if(secretHeadingClicks>=5){secretRoomSetting.hidden=false;secretHeadingClicks=0;}else{secretHeadingTimer=setTimeout(()=>{secretHeadingClicks=0;},1400);}});roomCodeInput.addEventListener("keydown",ev=>{if(ev.key==="Enter")roomCodeButton.click();});roomExitButton.addEventListener("click",exitHolidayRoom);

function handlePick(event) { if(holidayRoomMode){pickHolidayGift(event);return;} pickBook(event); }

function updateCamera() {
  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

function onPointerDown(event) {
  if (menusAreOpen() || interactionBusy) return;
  dragging = true;holidayPointerMoved=false;
  lastX = downX = event.clientX;lastY = downY = event.clientY;
  renderer.domElement.setPointerCapture?.(event.pointerId);
}
function onPointerMove(event) {
  if (menusAreOpen() || !dragging) return;
  if (Math.hypot(event.clientX-downX,event.clientY-downY)>5) holidayPointerMoved=true;
  if (!holidayRoomMode) {
    const deltaX = event.clientX - lastX;
    const deltaY = event.clientY - lastY;
    yaw -= deltaX * 0.005;
    pitch = THREE.MathUtils.clamp(pitch - deltaY * 0.005, -1.2, 1.2);
    updateCamera();
  }
  lastX = event.clientX;
  lastY = event.clientY;
}
function onPointerUp(event) {
  if(!dragging)return;
  const wasHolidayRoom=holidayRoomMode,wasClick=Math.hypot(event.clientX-downX,event.clientY-downY)<7;
  dragging=false;if(menusAreOpen()||interactionBusy)return;
  if(wasHolidayRoom){if(wasClick&&!holidayPointerMoved)handlePick(event);return;}
  if(wasClick)handlePick(event);
}
renderer.domElement.addEventListener("pointerdown", onPointerDown);
renderer.domElement.addEventListener("pointermove", onPointerMove);
renderer.domElement.addEventListener("pointerup", onPointerUp);
renderer.domElement.addEventListener("pointercancel", () => { dragging = false; });

startButton.addEventListener("click", () => {
  sphereVeil?.classList.add("hidden");
  intro.classList.add("hidden");
  help.style.opacity = "1";
  setTimeout(() => { intro.hidden = true; }, 650);
});
let introDismissed = false;
renderer.domElement.addEventListener("pointerdown", () => {
  if (!introDismissed) {
    introDismissed = true;
    intro.classList.add("hidden");
    setTimeout(() => { intro.hidden = true; }, 650);
  }
}, { once: true });

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!holidayRoomMode) { for (const ring of rings) ring.group.rotation.y += ring.speed * dt * orbitSpeedMultiplier; stars.rotation.y += dt * 0.002; }
  renderer.render(scene, camera);
  cssRenderer.render(scene, camera);
}
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  cssRenderer.setSize(innerWidth, innerHeight);
});
