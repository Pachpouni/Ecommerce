function formatPrice(amount) {
    return `${parseFloat(amount).toFixed(2)} dt`;
}

function showToast(message, type = "success") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === "success" ? "check-circle" : type === "error" ? "exclamation-circle" : "info-circle"}"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);

    if (window.MotionUI) {
        window.MotionUI.animate(toast, { opacity: [0, 1], x: [40, 0] }, { duration: 0.3 });
    }

    setTimeout(() => {
        if (window.MotionUI) {
            window.MotionUI.animate(toast, { opacity: [1, 0], x: [0, 40] }, { duration: 0.25 }).finished.then(() => toast.remove());
        } else {
            toast.remove();
        }
    }, 3200);
}

function waitForMotion(callback) {
    if (window.MotionUI) {
        callback();
        return;
    }
    document.addEventListener("motion-ready", callback, { once: true });
}

window.UI = { formatPrice, showToast, waitForMotion };
