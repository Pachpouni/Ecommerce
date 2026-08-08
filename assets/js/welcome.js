document.addEventListener("DOMContentLoaded", async () => {
    UI.waitForMotion(() => MotionUI.initPageAnimations());

    const filterGroup = document.getElementById("category-filter-group");
    if (filterGroup) {
        filterGroup.querySelectorAll(".filter-btn").forEach((btn, i) => {
            btn.setAttribute("data-animate", "");
            btn.style.transitionDelay = `${i * 0.05}s`;
        });
    }
});
