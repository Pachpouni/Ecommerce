document.addEventListener("DOMContentLoaded", () => {
    const registerBtn = document.getElementById("register-submit-btn");
    
    if (registerBtn) {
        registerBtn.addEventListener("click", async () => {
            const fn = document.getElementById("first-name").value.trim();
            const ln = document.getElementById("last-name").value.trim();
            const mail = document.getElementById("email").value.trim();
            const pw = document.getElementById("password").value;
            const cpw = document.getElementById("confirm-password").value;
            const tel = document.getElementById("phone").value.trim();
            const loc = document.getElementById("loc").value;
            const type = document.getElementById("garden-type").value;
            const agree = document.getElementById("agree-terms").checked;
            
            if (!fn || !ln || !mail || !pw || !cpw || !tel || !loc || !type) {
                UI.showToast("Please fill in all fields.", "error");
                return;
            }

            if (pw !== cpw) {
                UI.showToast("Passwords do not match.", "error");
                return;
            }

            if (!agree) {
                UI.showToast("You must agree to the Terms of Service.", "error");
                return;
            }
            
            try {
                const res = await fetch("/api/register", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ fn, ln, mail, pw, tel, loc, type })
                });
                
                const stat = await res.json();
                
                if (stat.status === "okk") {
                    UI.showToast("Account created successfully!");
                    setTimeout(() => { window.location.href = "/"; }, 800);
                } else if (stat.status === "email") {
                    UI.showToast("Email already exists.", "error");
                } else {
                    UI.showToast("An error occurred during registration.", "error");
                }
            } catch (err) {
                console.error(err);
                UI.showToast("An error occurred during registration.", "error");
            }
        });
    }
});