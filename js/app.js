/* =========================================================
   FEIJONAUTAS — Aplicação principal
   ========================================================= */

const state = {
  todos: [],
  filtrados: [],
  pagina: 1,
  porPagina: 30
};

function $(id) { return document.getElementById(id); }

function setMessage(texto, tipo = "info") {
  const el = $("message");
  el.textContent = texto;
  el.style.borderColor = tipo === "erro"
    ? "rgba(239, 83, 80, 0.45)"
    : tipo === "ok"
      ? "rgba(46, 204, 113, 0.4)"
      : "rgba(59, 158, 255, 0.18)";
}

function fmt(v, dec = 1) {
  if (v == null || !Number.isFinite(v)) return "—";
  return Number(v).toFixed(dec);
}

function media(arr) {
  const n = arr.filter(v => v != null && Number.isFinite(v));
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
}

function minMax(arr) {
  const n = arr.filter(v => v != null && Number.isFinite(v));
  if (!n.length) return { min: null, max: null };
  return { min: Math.min(...n), max: Math.max(...n) };
}

function formatTempo(ms) {
  const s = Math.floor(ms / 1000);
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

function atualizarMetricas(dados) {
  const t = media(dados.map(d => d.tBme));
  const p = media(dados.map(d => d.pBme));
  const u = media(dados.map(d => d.ur));
  const l = media(dados.map(d => d.lux));
  const uv = media(dados.map(d => d.uvIndex));
  const alt = media(dados.map(d => d.altitude));

  $("temperatureValue").innerHTML = `${fmt(t, 1)} <span>°C</span>`;
  $("pressureValue").innerHTML   = `${fmt(p, 1)} <span>hPa</span>`;
  $("humidityValue").innerHTML   = `${fmt(u, 1)} <span>%</span>`;
  $("luxValue").innerHTML        = `${fmt(l, 0)} <span>lux</span>`;
  $("uvValue").innerHTML         = `${fmt(uv, 2)} <span>índice</span>`;
  $("altitudeValue").innerHTML   = `${fmt(alt, 0)} <span>m</span>`;
  $("recordsValue").textContent  = dados.length.toLocaleString("pt-BR");

  const rT = minMax(dados.map(d => d.tBme));
  const rP = minMax(dados.map(d => d.pBme));
  const rU = minMax(dados.map(d => d.ur));
  const rL = minMax(dados.map(d => d.lux));
  const rUv = minMax(dados.map(d => d.uvIndex));
  const rA = minMax(dados.map(d => d.altitude));

  $("temperatureRange").textContent = rT.min != null ? `mín ${fmt(rT.min)} · máx ${fmt(rT.max)}` : "Sem dados";
  $("pressureRange").textContent    = rP.min != null ? `mín ${fmt(rP.min)} · máx ${fmt(rP.max)}` : "Sem dados";
  $("humidityRange").textContent    = rU.min != null ? `mín ${fmt(rU.min)} · máx ${fmt(rU.max)}` : "Sem dados";
  $("luxRange").textContent         = rL.min != null ? `mín ${fmt(rL.min, 0)} · máx ${fmt(rL.max, 0)}` : "Sem dados";
  $("uvRange").textContent          = rUv.min != null ? `mín ${fmt(rUv.min, 2)} · máx ${fmt(rUv.max, 2)}` : "Sem dados";
  $("altitudeRange").textContent    = rA.min != null ? `mín ${fmt(rA.min, 0)} · máx ${fmt(rA.max, 0)} m` : "Derivada da pressão";

  if (dados.length) {
    const durMin = ((dados.at(-1).tempoMs - dados[0].tempoMs) / 60000).toFixed(1);
    $("periodValue").textContent = `Duração filtrada ≈ ${durMin} min`;
  } else {
    $("periodValue").textContent = "Nenhuma coleta carregada";
  }
}

function renderTabela() {
  const body = $("recordsBody");
  const total = state.filtrados.length;
  const totalPag = Math.max(1, Math.ceil(total / state.porPagina));
  state.pagina = Math.min(Math.max(1, state.pagina), totalPag);

  const ini = (state.pagina - 1) * state.porPagina;
  const fatia = state.filtrados.slice(ini, ini + state.porPagina);

  if (!fatia.length) {
    body.innerHTML = `<tr><td colspan="13" class="empty-cell">Nenhum registro neste período.</td></tr>`;
  } else {
    body.innerHTML = fatia.map(d => {
      const isEvento = d.evento && d.evento !== "";
      return `<tr class="${isEvento ? "evento-queda" : ""}">
        <td>${formatTempo(d.tempoMs)}</td>
        <td>${fmt(d.tBme, 2)}</td>
        <td>${fmt(d.pBme, 2)}</td>
        <td>${fmt(d.altitude, 0)}</td>
        <td>${fmt(d.ur, 1)}</td>
        <td>${fmt(d.tMs, 2)}</td>
        <td>${fmt(d.pMs, 2)}</td>
        <td>${fmt(d.lux, 1)}</td>
        <td>${fmt(d.uvMv, 0)}</td>
        <td>${fmt(d.ax, 3)}</td>
        <td>${fmt(d.ay, 3)}</td>
        <td>${fmt(d.az, 3)}</td>
        <td>${d.evento || "—"}</td>
      </tr>`;
    }).join("");
  }

  $("tableInfo").textContent = total
    ? `${total.toLocaleString("pt-BR")} registros no filtro atual`
    : "Nenhum registro carregado.";
  $("pageInfo").textContent = `Página ${total ? state.pagina : 0} de ${total ? totalPag : 0}`;
  $("prevPageBtn").disabled = state.pagina <= 1;
  $("nextPageBtn").disabled = state.pagina >= totalPag || total === 0;
}

function aplicarFiltro() {
  // Filtro simples por tempo relativo usando os campos datetime-local
  // como “marcadores de posição” (útil quando não há timestamp absoluto)
  state.filtrados = state.todos.slice();
  state.pagina = 1;
  atualizarTudo();
  $("filterHint").textContent = "";
}

function atualizarTudo() {
  atualizarMetricas(state.filtrados);
  window.FeijoGraficos.atualizarGraficos(state.filtrados);
  window.FeijoVoo.atualizarPerfilVoo(state.filtrados);
  renderTabela();

  const tem = state.filtrados.length > 0;
  $("exportBtn").disabled = !tem;
  $("printBtn").disabled = !tem;
}

function carregarDados(registros, origem) {
  state.todos = registros;
  state.filtrados = registros.slice();
  state.pagina = 1;
  setMessage(`Carregado: ${registros.length.toLocaleString("pt-BR")} registros · ${origem}`, "ok");
  $("fileName").textContent = origem;
  atualizarTudo();
}

function init() {
  $("chooseFileBtn").addEventListener("click", () => $("fileInput").click());

  $("fileInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const texto = await file.text();
      const dados = window.FeijoLeitura.parseCSV(texto);
      carregarDados(dados, file.name);
    } catch (err) {
      setMessage(`Erro ao ler arquivo: ${err.message}`, "erro");
      console.error(err);
    }
  });

  $("sampleBtn").addEventListener("click", () => {
    const demo = window.FeijoLeitura.gerarDadosDemo(220);
    carregarDados(demo, "demonstração (subida simulada)");
  });

  $("prevPageBtn").addEventListener("click", () => {
    if (state.pagina > 1) { state.pagina--; renderTabela(); }
  });
  $("nextPageBtn").addEventListener("click", () => {
    const totalPag = Math.ceil(state.filtrados.length / state.porPagina);
    if (state.pagina < totalPag) { state.pagina++; renderTabela(); }
  });

  $("clearFilterBtn").addEventListener("click", () => {
    $("dateFrom").value = "";
    $("dateTo").value = "";
    state.filtrados = state.todos.slice();
    state.pagina = 1;
    $("filterHint").textContent = "";
    atualizarTudo();
  });

  $("dateFrom").addEventListener("change", aplicarFiltro);
  $("dateTo").addEventListener("change", aplicarFiltro);

  $("exportBtn").addEventListener("click", () => {
    if (!state.filtrados.length) return;
    const sep = ",";
    const header = [
      "Tempo_ms","Ciclo","Luminosidade_lux",
      "MPU_AX","MPU_AY","MPU_AZ","MPU_GX","MPU_GY","MPU_GZ","MPU_Temperatura_C",
      "BME_Temperatura_C","BME_Umidade_pct","BME_Pressao_hPa",
      "MS5611_Temperatura_C","MS5611_Pressao_mbar",
      "GUVA_ADC","GUVA_mV","Altitude_m","Status_Sensores","Estado_Queda","Evento","Boot"
    ].join(sep);

    const linhas = state.filtrados.map(d => [
      d.tempoMs, d.ciclo, d.lux,
      d.ax, d.ay, d.az, d.gx, d.gy, d.gz, d.tMpu,
      d.tBme, d.ur, d.pBme,
      d.tMs, d.pMs,
      d.uvAdc, d.uvMv, d.altitude != null ? d.altitude.toFixed(1) : "",
      d.status, d.estadoQueda, d.evento, d.boot
    ].map(v => v == null ? "" : v).join(sep));

    const blob = new Blob([[header, ...linhas].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "feijonautas_filtrado.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("printBtn").addEventListener("click", () => window.print());

  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
      link.classList.add("active");
    });
  });

  setMessage("Aguardando arquivo. Importe um CSV ou carregue a demonstração.");
}

document.addEventListener("DOMContentLoaded", init);