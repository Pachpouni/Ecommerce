document.addEventListener("DOMContentLoaded", () => {
    const loginBtn = document.getElementById("login-submit-btn");

    if (loginBtn) {
        loginBtn.addEventListener("click", async () => {
            const email = document.getElementById("email").value.trim();
            const pw = document.getElementById("password").value;

            if (!email || !pw) {
                UI.showToast("Please fill in all fields.", "error");
                return;
            }

            loginBtn.disabled = true;
            loginBtn.textContent = "Signing in...";

            try {
                const res = await fetch("/api/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, pw }),
                });

                const stat = await res.json();

                if (stat.status === "ok") {
                    UI.showToast("Welcome back!");
                    setTimeout(() => { window.location.href = "/"; }, 800);
                } else {
                    UI.showToast("Invalid email or password.", "error");
                    loginBtn.disabled = false;
                    loginBtn.textContent = "Login";
                }
            } catch (err) {
                console.error(err);
                UI.showToast("An error occurred during login.", "error");
                loginBtn.disabled = false;
                loginBtn.textContent = "Login";
            }
        });
    }
});