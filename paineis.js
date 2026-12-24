/* =========================================================
   PAINÉIS POR PERÍODO (usado por Treino e Estudo)
   Carregue depois do script.js e antes do treino-estudo.js.

   O quadro é uma figura só: em cima, as colunas de cada dia;
   embaixo, uma linha por matéria ou atividade, alinhada com os
   mesmos dias. Todos os números ficam escritos.

   Semana e Mês: uma coluna por dia. 3 meses: por semana.
   Ano: por mês. Clicar em uma semana ou mês abre o detalhe.
   ========================================================= */

window.paineis = (() => {

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const LETRAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const TIPOS = { semana: "Semana", mes: "Mês", tri: "3 meses", ano: "Ano" };

const dataDe = iso => new Date(`${iso}T12:00`);
function mais(iso, dias) { const d = dataDe(iso); d.setDate(d.getDate() + dias); return hojeISO(d); }
const segunda = iso => mais(iso, -((dataDe(iso).getDay() + 6) % 7));
const fimDoMes = iso => { const d = dataDe(iso); return hojeISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); };
const distancia = (a, b) => Math.round((dataDe(b) - dataDe(a)) / 86400000);
const curta = iso => iso.split("-").reverse().slice(0, 2).join("/");
const mudarMes = (iso, n) => { const d = dataDe(iso); return hojeISO(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)); };

function limites(tipo, ref) {
    if (tipo === "semana") { const ini = segunda(ref); return [ini, mais(ini, 6)]; }
    if (tipo === "mes") return [`${ref.slice(0, 7)}-01`, fimDoMes(ref)];
    if (tipo === "tri") { const ini = mais(segunda(ref), -84); return [ini, mais(ini, 90)]; }
    return [`${ref.slice(0, 4)}-01-01`, `${ref.slice(0, 4)}-12-31`];
}

function recuar(tipo, ref, n) {
    if (tipo === "semana") return mais(ref, 7 * n);
    if (tipo === "mes") return mudarMes(ref, n);
    if (tipo === "tri") return mais(ref, 91 * n);
    return `${Number(ref.slice(0, 4)) + n}-01-01`;
}

function intervalo({ tipo, ref }) {
    const hoje = hojeISO();
    const [ini, fim] = limites(tipo, ref);
    const ate = fim < hoje ? fim : hoje;
    const [antIni, antFim] = limites(tipo, recuar(tipo, tipo === "ano" || tipo === "mes" ? ini : ref, -1));
    // Período em andamento: compara até o mesmo dia do período anterior
    const antAte = [mais(antIni, distancia(ini, ate)), antFim].sort()[0];

    const colunas = [];
    if (tipo === "semana" || tipo === "mes") {
        for (let d = ini; d <= fim; d = mais(d, 1)) {
            const semana = dataDe(d).getDay();
            colunas.push({ ini: d, fim: d, rotulo: String(Number(d.slice(8))), sub: tipo === "semana" ? LETRAS[semana] : LETRAS[semana][0], fds: semana === 0 || semana === 6 });
        }
    } else if (tipo === "tri") {
        for (let d = ini; d <= fim; d = mais(d, 7)) colunas.push({ ini: d, fim: mais(d, 6), rotulo: curta(d), sub: "sem." });
    } else {
        for (let m = 0; m < 12; m++) { const d = `${ini.slice(0, 4)}-${pad(m + 1)}-01`; colunas.push({ ini: d, fim: fimDoMes(d), rotulo: MESES[m], sub: "" }); }
    }
    colunas.forEach(c => { c.hoje = c.ini <= hoje && hoje <= c.fim; c.futuro = c.ini > hoje; });

    const nome = tipo === "semana" ? `${curta(ini)} a ${curta(fim)}`
        : tipo === "mes" ? `${MESES[Number(ini.slice(5, 7)) - 1]}/${ini.slice(0, 4)}`
        : tipo === "tri" ? `${curta(ini)} a ${curta(fim)}` : ini.slice(0, 4);
    return { tipo, ini, fim, ate, dias: distancia(ini, ate) + 1, porDia: tipo === "semana" || tipo === "mes", nome, colunas, atual: fim >= hoje, anterior: { ini: antIni, fim: antAte } };
}

function criar(tipo = "semana") {
    const p = { tipo, ref: hojeISO() };
    return Object.assign(p, {
        mudarTipo(t) { if (TIPOS[t]) p.tipo = t; },
        mover(n) {
            if (!n) { p.ref = hojeISO(); return; }
            const novo = recuar(p.tipo, p.ref, n);
            p.ref = limites(p.tipo, novo)[0] > hojeISO() ? p.ref : novo;
        },
        irPara(iso) { p.ref = iso; },
        // Clique em semana ou mês: abre o detalhe
        abrir(iso) { p.tipo = p.tipo === "ano" ? "mes" : "semana"; p.ref = iso; }
    });
}

function filtro(p, prefixo, extra = "") {
    const i = intervalo(p);
    return `
        <div class="pn-filtro">
            <div class="pn-segmento" role="group" aria-label="Período">
                ${Object.entries(TIPOS).map(([id, nome]) => `<button type="button" data-action="${prefixo}-tipo" data-id="${id}" aria-pressed="${p.tipo === id}">${nome}</button>`).join("")}
            </div>
            <div class="pn-navegar">
                <button type="button" data-action="${prefixo}-mover" data-id="-1" aria-label="Período anterior">‹</button>
                <strong>${i.nome}</strong>
                <button type="button" data-action="${prefixo}-mover" data-id="1" aria-label="Próximo período" ${i.atual ? "disabled" : ""}>›</button>
                ${i.atual ? "" : `<button class="pn-voltar" type="button" data-action="${prefixo}-mover" data-id="0">Hoje</button>`}
            </div>
            ${extra}
        </div>`;
}

// Números do topo. itens: { nome, valor, unidade, atual, anterior, formato, nota }
function numeros(itens) {
    return `<div class="pn-numeros">${itens.map(k => {
        let nota = k.nota || "";
        if (k.anterior !== undefined && k.anterior !== null) {
            const dif = k.atual - k.anterior;
            nota = !k.anterior ? (k.atual ? "<span>nada no período anterior</span>" : "") : Math.abs(dif) < 1e-6 ? "igual ao anterior"
                : `${dif > 0 ? "▲" : "▼"} ${k.formato(Math.abs(dif))} <span>vs. ${k.formato(k.anterior)}</span>`;
        }
        return `<div>${k.cor ? `<i style="background:${k.cor}"></i>` : ""}<small>${k.nome}</small><strong>${k.valor}${k.unidade ? `<em> ${k.unidade}</em>` : ""}</strong><p>${nota || "&nbsp;"}</p></div>`;
    }).join("")}</div>`;
}

/* series: [{ nome, cor, valores }]   metas: [valor por coluna] ou null
   blocos: [{ titulo, linhas: [{ nome, cor, nota, valores, formato, total, acao, id }] }] */
function quadro({ intervalo: i, series, metas = null, formatoTopo, rotuloTopo, blocos, acaoColuna, selecionado, rotulos = null, rodape = "" }) {
    const n = i.colunas.length;
    const totais = i.colunas.map((_, c) => series.reduce((t, s) => t + (s.valores[c] || 0), 0));
    const teto = Math.max(...totais, ...(metas || [0]).map(m => m || 0), 0) || 1;
    const classe = (c, k) => `${c.hoje ? "hoje" : ""} ${c.futuro ? "futuro" : ""} ${c.fds ? "fds" : ""} ${selecionado && c.ini === selecionado ? "sel" : ""}`;
    const legenda = series.filter(s => s.valores.some(Boolean));

    return `
    ${legenda.length > 1 ? `<div class="pn-legenda">${legenda.map(s => `<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join("")}</div>` : ""}
    <div class="pn-rolar" tabindex="0" role="region" aria-label="Quadro do período" data-rolar>
        <div class="pn-quadro" style="--n:${n}" role="table">
            <div class="pn-linha pn-topo" role="row">
                <span class="pn-nome" role="rowheader"><small>${rotuloTopo}</small></span>
                ${i.colunas.map((c, k) => {
                    const meta = metas?.[k];
                    return `<span class="pn-col ${classe(c)}" role="cell" title="${esc(`${i.porDia ? curta(c.ini) : `${curta(c.ini)} a ${curta(c.fim)}`}: ${totais[k] ? formatoTopo(totais[k]) : "sem registro"}${meta ? ` · meta ${formatoTopo(meta)}` : ""}`)}">
                        ${meta && !c.futuro ? `<u style="bottom:${(meta / teto * 100).toFixed(2)}%"></u>` : ""}
                        <b style="height:${(totais[k] / teto * 100).toFixed(2)}%">${totais[k] ? `<em>${rotulos ? rotulos[k] : formatoTopo(totais[k])}</em>` : ""}${series.map(s => s.valores[k] ? `<i style="flex-grow:${s.valores[k]};background:${s.cor}"></i>` : "").reverse().join("")}</b>
                    </span>`;
                }).join("")}
                <span class="pn-total" role="cell"></span>
            </div>
            <div class="pn-linha pn-datas" role="row">
                <span class="pn-nome" role="columnheader"></span>
                ${i.colunas.map(c => `<button class="${classe(c)}" type="button" role="columnheader" data-action="${acaoColuna}" data-id="${c.ini}" ${c.futuro ? "disabled" : ""} aria-label="${i.porDia ? "Ver o dia" : "Abrir"} ${curta(c.ini)}"><b>${c.rotulo}</b><small>${c.sub}</small></button>`).join("")}
                <span class="pn-total" role="columnheader"><small>Total</small></span>
            </div>
            ${blocos.map(b => `
                ${b.titulo ? `<div class="pn-linha pn-bloco" role="row"><span class="pn-nome" role="rowheader">${b.titulo}</span></div>` : ""}
                ${b.linhas.map(l => {
                    const maior = Math.max(...l.valores.map(Math.abs), 1e-9);
                    return `
                    <div class="pn-linha" role="row">
                        <span class="pn-nome" role="rowheader"><i style="background:${l.cor}"></i><span><strong title="${esc(l.nome)}">${esc(l.nome)}</strong>${l.nota ? `<small>${l.nota}</small>` : ""}</span></span>
                        ${i.colunas.map((c, k) => {
                            const v = l.valores[k];
                            const conteudo = v ? `<span style="--c:${v < 0 ? "var(--ambar)" : l.cor};--f:${(18 + 42 * Math.abs(v) / maior).toFixed(0)}%">${l.formato(v)}</span>` : l.acao && i.porDia && !c.futuro ? `<span class="mais">+</span>` : "";
                            return l.acao && i.porDia && !c.futuro
                                ? `<button class="pn-celula ${classe(c)}" type="button" data-action="${l.acao}" data-id="${esc(l.id)}|${c.ini}" aria-label="${esc(l.nome)}, ${curta(c.ini)}: ${v ? l.formato(v) : "registrar"}">${conteudo}</button>`
                                : `<span class="pn-celula ${classe(c)}" role="cell">${conteudo}</span>`;
                        }).join("")}
                        <span class="pn-total" role="cell"><b>${l.total}</b></span>
                    </div>`;
                }).join("")}`).join("")}
        </div>
    </div>${rodape}`;
}

// Em tela estreita o quadro rola: mantém a posição e começa mostrando hoje
const posicoes = {};
function rolagem(alvo, chave) {
    const caixa = alvo.querySelector("[data-rolar]");
    if (!caixa) return;
    const hoje = caixa.querySelector(".pn-datas .hoje");
    caixa.scrollLeft = posicoes[chave] ?? (hoje ? hoje.offsetLeft + hoje.offsetWidth - caixa.clientWidth + 90 : 0);
    caixa.addEventListener("scroll", () => { posicoes[chave] = caixa.scrollLeft; }, { passive: true });
}

const cor = n => `var(--serie-${n})`;
return { criar, intervalo, filtro, numeros, quadro, rolagem, cor, curta, mais, segunda };

})();
