/* =========================================================
   TEMA CLARO E ESCURO
   Carregue no <head>, antes de tudo, para a página já abrir
   na cor certa. As cores do modo claro estão no tema-claro.css.
   A escolha fica guardada neste navegador.
   ========================================================= */

(() => {

const CHAVE = "gideon_tema";
let tema = "escuro";
try { if (localStorage.getItem(CHAVE) === "claro") tema = "claro"; } catch (e) { /* sem armazenamento */ }

function aplicar() {
    document.documentElement.dataset.tema = tema;
    document.querySelectorAll("[data-trocar-tema]").forEach(b => {
        b.textContent = tema === "claro" ? "☾ Modo escuro" : "☀ Modo claro";
        b.setAttribute("aria-label", tema === "claro" ? "Usar modo escuro" : "Usar modo claro");
    });
}

aplicar();

document.addEventListener("DOMContentLoaded", () => {
    aplicar();
    document.querySelectorAll("[data-trocar-tema]").forEach(b => b.addEventListener("click", () => {
        tema = tema === "claro" ? "escuro" : "claro";
        try { localStorage.setItem(CHAVE, tema); } catch (e) { /* vale só até fechar */ }
        aplicar();
    }));
});

// Mudou em outra aba: acompanha
window.addEventListener("storage", e => {
    if (e.key !== CHAVE) return;
    tema = e.newValue === "claro" ? "claro" : "escuro";
    aplicar();
});

})();
