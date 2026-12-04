// Стиль и яркость. Подключается в <head>, чтобы страница не мигала при загрузке.
const LOOK = (() => {
  const KEY = "p2p-course-look";
  const styles = [["mint", "Мята", "Спокойный зелёный, как был"], ["ocean", "Океан", "Синий, мягкие скругления"], ["paper", "Книга", "Тёплый фон и шрифт с засечками"], ["terminal", "Биржа", "Строгий, жёлтый акцент"]];
  const modes = [["auto", "Как в системе"], ["light", "Светлая"], ["dark", "Тёмная"]];
  let value = { style: "mint", mode: "auto" };
  try { value = { ...value, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) {}
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    const root = document.documentElement;
    root.dataset.style = value.style;
    root.dataset.theme = value.mode === "auto" ? (media.matches ? "dark" : "light") : value.mode;
  }
  media.addEventListener("change", apply);
  apply();
  return { styles, modes, get: k => value[k], set(k, v) { value[k] = v; try { localStorage.setItem(KEY, JSON.stringify(value)); } catch (e) {} apply(); } };
})();
