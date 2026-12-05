/* =========================================================
   FEIJONAUTAS — Leitura e normalização do CSV
   ========================================================= */

const COLUNAS_ESPERADAS = [
  "Tempo_ms", "Ciclo", "Luminosidade_lux",
  "MPU_AX", "MPU_AY", "MPU_AZ", "MPU_GX", "MPU_GY", "MPU_GZ", "MPU_Temperatura_C",
  "BME_Temperatura_C", "BME_Umidade_pct", "BME_Pressao_hPa",
  "MS5611_Temperatura_C", "MS5611_Pressao_mbar",
  "GUVA_ADC", "GUVA_mV",
  "Status_Sensores", "Estado_Queda", "Evento", "Boot"
];

function detectarSeparador(linha) {
  const virgulas = (linha.match(/,/g) || []).length;
  const pontosVirgula = (linha.match(/;/g) || []).length;
  return pontosVirgula > virgulas ? ";" : ",";
}

function limparNumero(valor) {
  if (valor == null || valor === "") return null;
  let s = String(valor).trim();
  if (!s || s === "---" || s.toLowerCase() === "nan") return null;
  if (s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

/** Altitude aproximada (m) a partir da pressão em hPa — ISA */
function pressaoParaAltitude(hPa) {
  if (hPa == null || hPa <= 0) return null;
  return 44330.77 * (1 - Math.pow(hPa / 1013.25, 0.1902632));
}

function parseCSV(texto) {
  const linhas = texto
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map(l => l.trim())
    .filter(l => l.length > 0);

  if (linhas.length < 2) throw new Error("Arquivo vazio ou sem dados.");

  const sep = detectarSeparador(linhas[0]);
  const cabecalho = linhas[0].split(sep).map(c => c.trim());

  const idx = {};
  COLUNAS_ESPERADAS.forEach(nome => {
    const i = cabecalho.findIndex(c => c === nome || c.toLowerCase() === nome.toLowerCase());
    idx[nome] = i >= 0 ? i : -1;
  });

  if (idx.Tempo_ms < 0 && cabecalho.length >= 15) {
    COLUNAS_ESPERADAS.forEach((nome, i) => { idx[nome] = i; });
  }

  const registros = [];

  for (let i = 1; i < linhas.length; i++) {
    const cols = linhas[i].split(sep);
    if (cols.length < 5) continue;

    const get = (nome) => {
      const j = idx[nome];
      return j >= 0 && j < cols.length ? cols[j].trim() : "";
    };

    const tempoMs = limparNumero(get("Tempo_ms"));
    if (tempoMs == null) continue;

    const pBme = limparNumero(get("BME_Pressao_hPa"));
    const pMs  = limparNumero(get("MS5611_Pressao_mbar"));

    const reg = {
      tempoMs,
      ciclo: limparNumero(get("Ciclo")) ?? 0,
      lux: limparNumero(get("Luminosidade_lux")),
      ax: limparNumero(get("MPU_AX")),
      ay: limparNumero(get("MPU_AY")),
      az: limparNumero(get("MPU_AZ")),
      gx: limparNumero(get("MPU_GX")),
      gy: limparNumero(get("MPU_GY")),
      gz: limparNumero(get("MPU_GZ")),
      tMpu: limparNumero(get("MPU_Temperatura_C")),
      tBme: limparNumero(get("BME_Temperatura_C")),
      ur: limparNumero(get("BME_Umidade_pct")),
      pBme,
      tMs: limparNumero(get("MS5611_Temperatura_C")),
      pMs,
      uvAdc: limparNumero(get("GUVA_ADC")),
      uvMv: limparNumero(get("GUVA_mV")),
      status: get("Status_Sensores") || "",
      estadoQueda: get("Estado_Queda") || "",
      evento: get("Evento") || "",
      boot: limparNumero(get("Boot")) ?? 0,
      ts: tempoMs,
      altitude: pressaoParaAltitude(pBme ?? pMs)
    };

    reg.uvIndex = reg.uvMv != null ? reg.uvMv / 100 : null;
    registros.push(reg);
  }

  if (!registros.length) throw new Error("Nenhum registro válido encontrado no arquivo.");
  registros.sort((a, b) => a.tempoMs - b.tempoMs);
  return registros;
}

/** Demo realista de subida + estabilização */
function gerarDadosDemo(n = 200) {
  const dados = [];
  for (let i = 0; i < n; i++) {
    const t = i * 5000;
    const fase = i / (n - 1);

    // Subida até ~2200 m e depois leve oscilação
    const altitudeAprox = fase < 0.75
      ? fase / 0.75 * 2200
      : 2200 + Math.sin((fase - 0.75) * 20) * 40;

    const pBase = 1013.25 * Math.pow(1 - (0.0065 * altitudeAprox) / 288.15, 5.255);
    const tBme = 24.8 - (altitudeAprox / 2200) * 11 + Math.sin(i / 11) * 0.6;
    const ur = Math.max(12, 58 - (altitudeAprox / 2200) * 28 + Math.sin(i / 8) * 2.5);
    const lux = fase < 0.2
      ? 90 + Math.random() * 50
      : 7000 + Math.sin(i / 6) * 1800 + Math.random() * 500;

    const pBme = +(pBase + (Math.random() - 0.5) * 0.35).toFixed(2);

    dados.push({
      tempoMs: t,
      ciclo: i + 1,
      lux: +lux.toFixed(1),
      ax: +((Math.random() - 0.5) * 0.35).toFixed(3),
      ay: +((Math.random() - 0.5) * 0.3).toFixed(3),
      az: +(9.81 + (Math.random() - 0.5) * 0.2).toFixed(3),
      gx: +((Math.random() - 0.5) * 0.06).toFixed(4),
      gy: +((Math.random() - 0.5) * 0.06).toFixed(4),
      gz: +((Math.random() - 0.5) * 0.05).toFixed(4),
      tMpu: +(tBme + 1.6 + Math.random() * 0.3).toFixed(2),
      tBme: +tBme.toFixed(2),
      ur: +ur.toFixed(1),
      pBme,
      tMs: +(tBme - 0.25 + Math.random() * 0.25).toFixed(2),
      pMs: +(pBase * 0.999 + (Math.random() - 0.5) * 0.4).toFixed(2),
      uvAdc: Math.round(70 + (altitudeAprox / 2200) * 480 + Math.random() * 25),
      uvMv: Math.round(80 + (altitudeAprox / 2200) * 420 + Math.random() * 20),
      status: "BH=OK|MPU=OK|BME=OK|MS=OK|UV=OK|SD=OK",
      estadoQueda: "NORMAL",
      evento: "",
      boot: 1,
      ts: t,
      altitude: pressaoParaAltitude(pBme),
      uvIndex: null
    });
    dados[i].uvIndex = +(dados[i].uvMv / 100).toFixed(2);
  }
  return dados;
}

window.FeijoLeitura = { parseCSV, gerarDadosDemo, limparNumero, pressaoParaAltitude };