import { router, handleAction } from "./router.js";

window.addEventListener("hashchange", router);

document.addEventListener("click", (e) => {
  const route = e.target.dataset.route;
  if (route) {
    window.location.hash = route;
    return;
  }
  const action = e.target.dataset.action;
  if (action) {
    handleAction(action, e.target);
    return;
  }
});

router();
