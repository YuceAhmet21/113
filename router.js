import { store } from "./store.js";
import { createSingleGame, applyActionSingle, undo } from "./okey.js";

const DEFAULT_NAMES = ["Ahmet", "Halitcan", "Kübra", "Zekos"];

export function router(){
  const app = document.getElementById("app");
  const hash = window.location.hash || "#/menu";

  if(hash==="#/menu"){
    app.innerHTML = `
      <div class="screen">
        <div class="title">YazBoz</div>
        <button class="btn btn-101" data-route="#/pick-game/101">101</button>
        <button class="btn btn-okey" data-route="#/pick-game/okey">Okey</button>
      </div>`;
    return;
  }

  if(hash==="#/pick-game/101"){
    app.innerHTML = `
      <div class="screen">
        <div class="title">101</div>
        <button class="btn btn-mode" data-route="#/101/single">Tekli</button>
        <button class="btn btn-mode" data-route="#/101/pair">Eşli</button>
        <button class="btn btn-back" data-route="#/menu">Menü</button>
      </div>`;
    return;
  }

  if(hash==="#/pick-game/okey"){
    app.innerHTML = `
      <div class="screen">
        <div class="title">Okey</div>
        <button class="btn btn-mode" data-route="#/okey/start">Tekli</button>
        <button class="btn btn-mode" data-route="#/okey/pair">Eşli</button>
        <button class="btn btn-back" data-route="#/menu">Menü</button>
      </div>`;
    return;
  }

  if(hash==="#/okey/start"){
    let buttons="";
    for(let i=7;i<=37;i+=2){
      buttons += `<button class="score-btn" data-action="okey.pickStart" data-score="${i}">${i}</button>`;
    }
    app.innerHTML = `
      <div class="screen">
        <div class="title">Lütfen başlangıç puanı seçiniz</div>
        <div class="grid">${buttons}</div>
        <button class="btn btn-back" data-route="#/menu">Menü</button>
      </div>`;
    return;
  }

  if(hash==="#/okey/single"){
    const state = store.routeData.okey.state;
    if(!state){
      // if user landed here without choosing startScore, redirect silently
      window.location.hash = "#/okey/start";
      return;
    }
    app.innerHTML = renderOkeySingle(state);
    return;
  }

  if(hash==="#/okey/pair"){
    // scaffold screen without warnings
    app.innerHTML = `
      <div class="screen">
        <div class="title">Okey Eşli</div>
        <div class="subtitle"> </div>
        <button class="btn btn-back" data-route="#/menu">Menü</button>
      </div>`;
    return;
  }

  if(hash==="#/101/single"){
    app.innerHTML = `
      <div class="screen">
        <div class="title">101 Tekli</div>
        <button class="btn btn-back" data-route="#/menu">Menü</button>
      </div>`;
    return;
  }

  if(hash==="#/101/pair"){
    app.innerHTML = `
      <div class="screen">
        <div class="title">101 Eşli</div>
        <button class="btn btn-back" data-route="#/menu">Menü</button>
      </div>`;
    return;
  }

  // unknown route: go menu (no warning)
  window.location.hash = "#/menu";
}

export function handleAction(action, el){
  // Start score pick
  if(action === "okey.pickStart"){
    const score = Number(el.dataset.score);
    store.routeData.okey.startScore = score;
    store.routeData.okey.state = createSingleGame(score, DEFAULT_NAMES);
    window.location.hash = "#/okey/single";
    return true;
  }

  // Okey Single actions
  const state = store.routeData.okey.state;
  if(!state) return false;

  if(action === "okey.undo"){
    undo(state);
    router();
    return true;
  }
  if(action === "okey.menu"){
    window.location.hash = "#/menu";
    return true;
  }

  if(action === "okey.bitter" || action === "okey.okey" || action === "okey.gosterge" || action === "okey.ceza"){
    const byIndex = Number(el.dataset.byIndex);
    const targetIndex = el.dataset.targetIndex !== undefined ? Number(el.dataset.targetIndex) : undefined;

    const typeMap = {
      "okey.bitter": "BITTER",
      "okey.okey": "OKEY",
      "okey.gosterge": "GOSTERGE",
      "okey.ceza": "CEZA",
    };
    applyActionSingle(state, { type: typeMap[action], byIndex, targetIndex });
    router();
    return true;
  }

  return false;
}

function renderOkeySingle(state){
  const alive = state.players.filter(p=>!p.eliminated).length;

  const header = `
    <div class="topbar">
      <div class="left">
        <button class="pill gold" data-action="okey.undo">Geri Al</button>
      </div>
      <div class="right">
        <button class="pill" data-action="okey.menu">Menü</button>
      </div>
    </div>
  `;

  const tableRows = state.players.map((p,i)=>`
    <tr>
      <td>${p.name}</td>
      <td>${p.score}</td>
      <td>${p.eliminated ? "E" : ""}</td>
    </tr>
  `).join("");

  const historyRows = state.history.slice(-8).reverse().map(h => {
    const m = h.meta || {};
    if(m.type === "START") return `<tr><td>Başlangıç</td><td>${state.startScore}</td></tr>`;
    if(m.type === "BITTER") return `<tr><td>Biter</td><td>${state.players[m.by]?.name ?? ""}</td></tr>`;
    if(m.type === "OKEY") return `<tr><td>Okey</td><td>${state.players[m.by]?.name ?? ""}</td></tr>`;
    if(m.type === "GOSTERGE") return `<tr><td>Gösterge</td><td>${state.players[m.by]?.name ?? ""}</td></tr>`;
    if(m.type === "CEZA") return `<tr><td>Ceza</td><td>${state.players[m.target]?.name ?? ""}</td></tr>`;
    return `<tr><td>${m.type ?? ""}</td><td></td></tr>`;
  }).join("");

  const cards = state.players.map((p,i)=>{
    const cls = [
      "card",
      p.eliminated ? "eliminated" : "",
      state.activeIndex === i ? "active" : ""
    ].join(" ");
    return `
      <div class="${cls}">
        <div class="name">
          <span>${p.name}</span>
          <span class="badge">${p.score}${p.eliminated ? " • elendi" : ""}</span>
        </div>

        <div class="small-row">
          <button class="gbtn g-orange" ${p.eliminated ? "disabled" : ""} data-action="okey.gosterge" data-by-index="${i}">Gösterge</button>
          <button class="gbtn g-red" ${p.eliminated ? "disabled" : ""} data-action="okey.ceza" data-by-index="${i}" data-target-index="${i}">Ceza</button>
        </div>

        <div class="row-btns">
          <button class="gbtn g-green" ${p.eliminated ? "disabled" : ""} data-action="okey.bitter" data-by-index="${i}">Biter</button>
          <button class="gbtn g-blue" ${p.eliminated ? "disabled" : ""} data-action="okey.okey" data-by-index="${i}">Okey</button>
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="screen">
      ${header}
      <div class="title">Okey Tekli</div>

      <div class="game-wrap">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Oyuncu</th><th>Puan</th><th></th></tr></thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>

        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Geçmiş</th><th></th></tr></thead>
            <tbody>${historyRows || ""}</tbody>
          </table>
        </div>

        <div class="cards">${cards}</div>
      </div>
    </div>
  `;
}
