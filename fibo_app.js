const AMIGO_A_REASIG = {
  1: 2, 2: 3, 3: 5, 4: 7, 5: 10, 6: 14, 7: 20, 8: 29, 9: 43, 10: 19,
  11: 8, 12: 18, 13: 16, 14: 23, 15: 27, 16: 37, 17: 4, 18: 26, 19: 22, 20: 21,
  21: 13, 22: 17, 23: 15, 24: 24, 25: 12, 26: 25, 27: 6, 28: 40, 29: 41, 30: 9,
  31: 34, 32: 11, 33: 45, 34: 28, 35: 38, 36: 30, 37: 42, 38: 35, 39: 31, 40: 32,
  41: 33, 42: 1, 43: 44, 44: 46, 45: 36, 46: 39
};

const REASIG_A_AMIGO = {};
Object.keys(AMIGO_A_REASIG).forEach((k) => {
  const amigoNum = Number(k);
  const reasigNum = AMIGO_A_REASIG[amigoNum];
  REASIG_A_AMIGO[reasigNum] = amigoNum;
});

const BRUMA_FIBO_KEY = "bruma_fibo_46_historial_v1";
let historialBrumaFibo = []; // Solo guarda cargas (cada carga guarda los números reasignados marcados)
let ventanaFibo = 3; // 3, 5 o 0 (todo)
let vistaFibo = "cloud"; // "cloud" o "hbar"
let nombresMap = {};
let deferredInstallPrompt = null;

function cargarHistorialBrumaFibo() {
  try {
    const raw = localStorage.getItem(BRUMA_FIBO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function guardarHistorialBrumaFibo() {
  try {
    localStorage.setItem(BRUMA_FIBO_KEY, JSON.stringify(historialBrumaFibo));
  } catch (_) {}
}

function getNombre(id) {
  return nombresMap[id] || `Amigo #${id}`;
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

function manejarClickInstalar() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.finally(() => {
      deferredInstallPrompt = null;
    });
    return;
  }
  const helpBox = document.getElementById("install-help");
  const helpText = document.getElementById("install-help-text");
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  helpText.textContent = isIOS
    ? "En iPhone/iPad: tocá Compartir y elegí 'Agregar a inicio'."
    : "Abrí el menú del navegador (⋮) y tocá 'Instalar aplicación' o 'Agregar a la pantalla principal'.";
  helpBox.classList.remove("hidden");
}

function construirGrillaAmigos() {
  const grid = document.getElementById("grilla-amigos");
  if (!grid) return;
  let html = "";
  for (let a = 1; a <= 46; a++) {
    const r = AMIGO_A_REASIG[a];
    html += `
      <label class="asist-check">
        <input type="checkbox" value="${a}" class="chk-amigo" />
        <span><strong>${a}</strong> → <b>${r}</b></span>
      </label>
    `;
  }
  grid.innerHTML = html;
}

function renderizarTablaReasignacion() {
  const cont = document.getElementById("tabla-reasig");
  if (!cont) return;
  let html = "";
  for (let r = 1; r <= 46; r++) {
    const amigoOrigen = REASIG_A_AMIGO[r];
    const reasigDelAmigo = AMIGO_A_REASIG[r];
    html += `
      <article class="row-item">
        <div class="pos-num">#${r}</div>
        <div class="person-main">
          <div class="person-top">
            <span class="person-id">Amigo ${r}</span>
            <span class="person-name">${getNombre(r)}</span>
            <span class="tag-bloque">Reasig → ${reasigDelAmigo}</span>
          </div>
        </div>
        <div class="person-right">
          <span class="prob-val">Viene de #${amigoOrigen}</span>
        </div>
      </article>
    `;
  }
  cont.innerHTML = html;
}

function calcularDensidadGaussiana(arr) {
  const sigma = 2.15;
  const twoSigmaSq = 2 * sigma * sigma;
  const densidad = new Array(46).fill(0);
  for (let x = 0; x < 46; x++) {
    let suma = 0;
    for (let i = 0; i < 46; i++) {
      if (arr[i] > 0) {
        const d = x - i;
        suma += arr[i] * Math.exp(-(d * d) / twoSigmaSq);
      }
    }
    densidad[x] = suma;
  }
  return densidad;
}

function obtenerConteoReasignadosEnVentana() {
  const conteo = new Array(46).fill(0);
  const tramo = ventanaFibo > 0 ? historialBrumaFibo.slice(-ventanaFibo) : historialBrumaFibo;
  tramo.forEach((entry) => {
    (entry.reasignados || []).forEach((num) => {
      const idx = Number(num) - 1;
      if (idx >= 0 && idx < 46) conteo[idx] += 1;
    });
  });
  return { conteo, cargasCount: tramo.length };
}

function renderizarBrumaFibo() {
  const { conteo, cargasCount } = obtenerConteoReasignadosEnVentana();
  const densidad = calcularDensidadGaussiana(conteo);
  const totalHits = conteo.reduce((a, b) => a + b, 0);
  const maxDens = Math.max(...densidad, 0.001);

  const zonasDef = [
    { nombre: "Z1", rango: "1–11", ini: 0, fin: 10 },
    { nombre: "Z2", rango: "12–22", ini: 11, fin: 21 },
    { nombre: "Z3", rango: "23–33", ini: 22, fin: 32 },
    { nombre: "Z4", rango: "34–44", ini: 33, fin: 43 },
    { nombre: "Z5", rango: "45–46", ini: 44, fin: 45 }
  ];

  const pesosZonas = zonasDef.map((z) => {
    let suma = 0;
    for (let k = z.ini; k <= z.fin; k++) suma += densidad[k];
    return { ...z, peso: suma };
  });
  const totalPeso = pesosZonas.reduce((acc, z) => acc + z.peso, 0) || 1;

  let zonaTxt = "—";
  let picoTxt = "—";
  if (totalHits > 0) {
    const topZ = [...pesosZonas].sort((a, b) => b.peso - a.peso)[0];
    const pct = Math.round((topZ.peso / totalPeso) * 100);
    zonaTxt = `${topZ.nombre} (${pct}%)`;
    const idxPico = densidad.indexOf(Math.max(...densidad));
    const rIni = Math.max(1, idxPico + 1 - 2);
    const rFin = Math.min(46, idxPico + 1 + 2);
    picoTxt = `${rIni}°–${rFin}°`;
  }

  document.getElementById("stat-cargas").textContent = `${cargasCount} (${totalHits})`;
  document.getElementById("stat-zona").textContent = zonaTxt;
  document.getElementById("stat-pico").textContent = picoTxt;

  const winLabel = ventanaFibo === 0 ? "Todo" : `Últ. ${ventanaFibo}`;
  document.getElementById("hint-fibo").innerHTML =
    `Bruma acumulada (<strong>${winLabel} · Mañana</strong>): cada amigo cargado se desplaza a su número reasignado y pinta la zona.`;

  const zonasEl = document.getElementById("zonas-fibo");
  if (zonasEl) {
    zonasEl.innerHTML = pesosZonas.map((z) => {
      const pct = totalHits > 0 ? Math.round((z.peso / totalPeso) * 100) : 0;
      const alpha = totalHits > 0 ? Math.min(0.45, 0.08 + (pct / 100) * 0.65) : 0.06;
      const borderCol = pct >= 28 ? "rgba(239,68,68,0.65)" : (pct >= 18 ? "rgba(249,115,22,0.45)" : "rgba(148,163,184,0.18)");
      return `
        <div style="background:rgba(249,115,22,${alpha.toFixed(2)}); border:1px solid ${borderCol}; border-radius:8px; padding:6px 4px; text-align:center;">
          <div style="font-size:10px; color:#cbd5e1; font-weight:600;">${z.nombre}</div>
          <div style="font-size:12px; font-weight:700; color:#fff;">${pct}%</div>
          <div style="font-size:9px; color:#94a3b8;">${z.rango}</div>
        </div>
      `;
    }).join("");
  }

  const hbarEl = document.getElementById("hbar-fibo");
  const canvasWrap = document.getElementById("canvas-wrap-fibo");

  if (vistaFibo === "hbar") {
    canvasWrap.classList.add("hidden");
    hbarEl.classList.remove("hidden");
    hbarEl.innerHTML = Array.from({ length: 46 }, (_, idx) => {
      const pos = idx + 1;
      const val = conteo[idx];
      const wBar = totalHits > 0 ? Math.min(100, Math.round((densidad[idx] / maxDens) * 100)) : 0;
      return `
        <div class="hbar-row">
          <span class="hbar-pos">${pos}°</span>
          <div class="hbar-bars">
            <div class="hbar-track"><div class="hbar-fill-m" style="width:${wBar}%; background: linear-gradient(90deg, #fbbf24, #ef4444);"></div></div>
          </div>
          <div class="hbar-nums"><span class="num-m">${val}</span></div>
        </div>
      `;
    }).join("");
    return;
  }

  hbarEl.classList.add("hidden");
  canvasWrap.classList.remove("hidden");

  const canvas = document.getElementById("canvas-fibo");
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(300, rect.width || 320);
  const height = 230;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const padLeft = 14;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const slotW = plotW / 46;

  zonasDef.forEach((z, idxZ) => {
    const x0 = padLeft + z.ini * slotW;
    const wZ = (z.fin - z.ini + 1) * slotW;
    ctx.fillStyle = idxZ % 2 === 0 ? "rgba(15, 23, 42, 0.55)" : "rgba(30, 41, 59, 0.35)";
    ctx.fillRect(x0, padTop, wZ, plotH);
  });

  if (totalHits > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) {
      const dNorm = densidad[i] / maxDens;
      if (dNorm < 0.08) continue;
      const cx = padLeft + (i + 0.5) * slotW;
      const cy = padTop + plotH * (0.58 - dNorm * 0.22);
      const radius = slotW * (2.6 + dNorm * 3.4);
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius);
      if (dNorm >= 0.72) {
        grad.addColorStop(0, `rgba(239, 68, 68, ${(0.34 * dNorm).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(249, 115, 22, ${(0.22 * dNorm).toFixed(3)})`);
        grad.addColorStop(1, "rgba(249, 115, 22, 0)");
      } else if (dNorm >= 0.38) {
        grad.addColorStop(0, `rgba(245, 158, 11, ${(0.26 * dNorm).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(251, 191, 36, ${(0.12 * dNorm).toFixed(3)})`);
        grad.addColorStop(1, "rgba(251, 191, 36, 0)");
      } else {
        grad.addColorStop(0, `rgba(250, 204, 21, ${(0.16 * dNorm).toFixed(3)})`);
        grad.addColorStop(1, "rgba(250, 204, 21, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const cx = padLeft + (i + 0.5) * slotW;
      const dNorm = densidad[i] / maxDens;
      const cy = padTop + plotH - dNorm * (plotH * 0.78) - 6;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else {
    ctx.fillStyle = "#64748b";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Cargá amigos (1–46) para pintar la bruma reasignada", width / 2, padTop + plotH / 2);
  }

  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px sans-serif";
  ctx.textAlign = "center";
  [1, 6, 11, 17, 22, 28, 33, 39, 44, 46].forEach((pos) => {
    const cx = padLeft + (pos - 0.5) * slotW;
    ctx.fillText(String(pos), cx, height - 8);
  });
}

function manejarCargaFibo(e) {
  e.preventDefault();
  const txt = document.getElementById("inp-amigos").value.trim();
  const checked = Array.from(document.querySelectorAll(".chk-amigo:checked")).map((c) => Number(c.value));
  const amigosSet = new Set(checked);

  if (txt) {
    txt.split(/[,;\s]+/).forEach((tok) => {
      const n = Number(tok.replace("#", "").trim());
      if (Number.isInteger(n) && n >= 1 && n <= 46) amigosSet.add(n);
    });
  }

  const amigosArr = Array.from(amigosSet).sort((a, b) => a - b);
  const reasignadosArr = amigosArr.map((a) => AMIGO_A_REASIG[a]);

  // Solo guardamos la bruma (no guardamos jornadas ni listas de historial)
  historialBrumaFibo.push({
    reasignados: reasignadosArr
  });
  guardarHistorialBrumaFibo();
  renderizarBrumaFibo();

  document.querySelectorAll(".chk-amigo").forEach((c) => { c.checked = false; });
  document.getElementById("inp-amigos").value = "";
  const paresTxt = amigosArr.map((a) => `${a}→${AMIGO_A_REASIG[a]}`).join(", ");
  document.getElementById("msg-fibo").textContent = `Bruma actualizada (${paresTxt || "sin selección"}).`;
}

function resetearBrumaFibo() {
  historialBrumaFibo = [];
  guardarHistorialBrumaFibo();
  renderizarBrumaFibo();
  document.getElementById("msg-fibo").textContent = "Bruma reiniciada.";
}

document.getElementById("form-carga-fibo").addEventListener("submit", manejarCargaFibo);
document.getElementById("btn-limpiar-bruma").addEventListener("click", resetearBrumaFibo);
document.getElementById("btn-toggle-carga").addEventListener("click", () => {
  document.getElementById("panel-carga").classList.toggle("hidden");
});
document.getElementById("btn-instalar").addEventListener("click", manejarClickInstalar);
document.getElementById("btn-cerrar-help").addEventListener("click", () => {
  document.getElementById("install-help").classList.add("hidden");
});

document.getElementById("btn-win-3").addEventListener("click", () => {
  ventanaFibo = 3;
  ["btn-win-3", "btn-win-5", "btn-win-all"].forEach((id, i) => {
    document.getElementById(id).classList.toggle("active", i === 0);
  });
  renderizarBrumaFibo();
});
document.getElementById("btn-win-5").addEventListener("click", () => {
  ventanaFibo = 5;
  ["btn-win-3", "btn-win-5", "btn-win-all"].forEach((id, i) => {
    document.getElementById(id).classList.toggle("active", i === 1);
  });
  renderizarBrumaFibo();
});
document.getElementById("btn-win-all").addEventListener("click", () => {
  ventanaFibo = 0;
  ["btn-win-3", "btn-win-5", "btn-win-all"].forEach((id, i) => {
    document.getElementById(id).classList.toggle("active", i === 2);
  });
  renderizarBrumaFibo();
});

document.getElementById("btn-view-cloud").addEventListener("click", () => {
  vistaFibo = "cloud";
  document.getElementById("btn-view-cloud").classList.add("active");
  document.getElementById("btn-view-hbar").classList.remove("active");
  renderizarBrumaFibo();
});
document.getElementById("btn-view-hbar").addEventListener("click", () => {
  vistaFibo = "hbar";
  document.getElementById("btn-view-hbar").classList.add("active");
  document.getElementById("btn-view-cloud").classList.remove("active");
  renderizarBrumaFibo();
});

window.addEventListener("resize", () => {
  if (vistaFibo === "cloud") renderizarBrumaFibo();
});

async function iniciarFibo() {
  try {
    const res = await fetch("nombres_46.json", { cache: "no-store" }).catch(() => null);
    if (res && res.ok) {
      const arr = await res.json();
      arr.forEach((x) => { nombresMap[x.id] = x.nombre; });
    }
  } catch (_) {}

  historialBrumaFibo = cargarHistorialBrumaFibo();
  construirGrillaAmigos();
  renderizarTablaReasignacion();
  renderizarBrumaFibo();
}

iniciarFibo();
