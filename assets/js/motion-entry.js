import { animate, stagger, inView } from "motion";

function initPageAnimations() {
    const hero = document.querySelector(".hero-content");
    if (hero) {
        animate(hero, { opacity: [0, 1], y: [40, 0] }, { duration: 0.7, easing: [0.22, 1, 0.36, 1] });
    }

    document.querySelectorAll("[data-animate]").forEach((el) => {
        inView(
            el,
            () => {
                animate(
                    el,
                    { opacity: [0, 1], y: [28, 0] },
                    { duration: 0.55, easing: [0.22, 1, 0.36, 1] }
                );
            },
            { amount: 0.2 }
        );
    });

    inView(
        ".section-title, .section-subtitle",
        (el) => {
            animate(el, { opacity: [0, 1], y: [16, 0] }, { duration: 0.5 });
        },
        { amount: 0.5 }
    );
}

function animateStaggerChildren(container, selector, options = {}) {
    const items = container.querySelectorAll(selector);
    if (!items.length) return;
    animate(
        items,
        { opacity: [0, 1], y: [24, 0], scale: [0.97, 1] },
        { delay: stagger(0.07), duration: 0.45, easing: [0.22, 1, 0.36, 1], ...options }
    );
}

function animateModalOpen(overlay, modal) {
    overlay.style.visibility = "visible";
    overlay.style.pointerEvents = "auto";
    animate(overlay, { opacity: [0, 1] }, { duration: 0.25 });
    animate(
        modal,
        { opacity: [0, 1], scale: [0.92, 1], y: [-16, 0] },
        { duration: 0.35, easing: [0.22, 1, 0.36, 1] }
    );
}

async function animateModalClose(overlay, modal) {
    await Promise.all([
        animate(overlay, { opacity: [1, 0] }, { duration: 0.2 }).finished,
        animate(modal, { opacity: [1, 0], scale: [1, 0.95], y: [0, -8] }, { duration: 0.2 }).finished,
    ]);
    overlay.style.visibility = "hidden";
    overlay.style.pointerEvents = "none";
}

function animateCartBadge(el) {
    if (!el) return;
    animate(el, { scale: [1, 1.35, 1] }, { duration: 0.4, easing: "ease-out" });
}

function animateButtonPress(btn) {
    if (!btn) return;
    animate(btn, { scale: [1, 0.96, 1] }, { duration: 0.2 });
}

window.MotionUI = {
    animate,
    stagger,
    inView,
    initPageAnimations,
    animateStaggerChildren,
    animateModalOpen,
    animateModalClose,
    animateCartBadge,
    animateButtonPress,
};

document.dispatchEvent(new Event("motion-ready"));
