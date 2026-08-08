document.addEventListener("DOMContentLoaded", async () => {
    const modal = document.getElementById("plantModal");
    const addPlantBtn = document.getElementById("addPlantBtn");
    const closeModalBtn = document.getElementById("closeModal");
    const cancelBtn = document.getElementById("cancelBtn");
    const addBtn = document.getElementById("addP");
    const plantForm = document.getElementById("plantForm");
    const modalTitle = document.getElementById("modalTitle");
    const productsTable = document.getElementById("products-table-body");

    let editingId = null;

    try {
        const res = await fetch("/api/connected");
        const stat = await res.json();
        if (stat.role !== "admin" || !stat.id) {
            window.location.href = "/error";
            return;
        }
    } catch {
        window.location.href = "/error";
        return;
    }

    document.querySelectorAll(".menu-item")[2]?.addEventListener("click", () => {
        window.location.href = "/admin/orders";
    });

    document.querySelector(".back-to-site")?.addEventListener("click", () => {
        window.location.href = "/";
    });

    async function loadStats() {
        try {
            const res = await fetch("/api/admin/stats");
            const data = await res.json();
            const cards = document.querySelectorAll(".stat-card .value");
            if (cards[0]) cards[0].textContent = data.totalSales;
            if (cards[1]) cards[1].textContent = data.totalProducts;
            if (cards[2]) cards[2].textContent = data.totalCustomers;
            if (cards[3]) cards[3].textContent = `${data.totalRevenue} dt`;
        } catch (err) {
            console.error(err);
        }
    }

    async function loadProducts() {
        try {
            const res = await fetch("/api/admin/products");
            const data = await res.json();
            productsTable.innerHTML = "";

            if (!data.products?.length) {
                productsTable.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#64748b;">No products yet. Add your first plant!</td></tr>`;
                return;
            }

            data.products.forEach((product) => {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td data-label="ID">${product.id}</td>
                    <td data-label="Image"><img src="${product.img || 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=80'}" alt="${product.name}" class="table-thumb"></td>
                    <td data-label="Name">${product.name}</td>
                    <td data-label="Category">${product.cat}</td>
                    <td data-label="Price">${parseFloat(product.price).toFixed(2)} dt</td>
                    <td data-label="Stock">${product.qte}</td>
                    <td data-label="Actions">
                        <button class="action-btn edit-btn" data-id="${product.id}" title="Edit"><i class="fas fa-edit"></i></button>
                        <button class="action-btn delete-btn" data-id="${product.id}" title="Delete"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                productsTable.appendChild(row);
            });

            bindTableActions(data.products);
        } catch (err) {
            console.error(err);
        }
    }

    function bindTableActions(products) {
        document.querySelectorAll(".edit-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                const id = parseInt(btn.dataset.id);
                const product = products.find((p) => p.id === id);
                if (!product) return;

                editingId = id;
                modalTitle.textContent = "Edit Plant";
                document.getElementById("plantName").value = product.name;
                document.getElementById("plantCategory").value = product.cat;
                document.getElementById("plantPrice").value = product.price;
                document.getElementById("plantStock").value = product.qte;
                document.getElementById("plantDescription").value = product.label || "";
                document.getElementById("plantImageUrl").value = product.img || "";
                modal.style.display = "flex";
            });
        });

        document.querySelectorAll(".delete-btn").forEach((btn) => {
            btn.addEventListener("click", async () => {
                const id = btn.dataset.id;
                if (!confirm("Delete this plant permanently?")) return;
                try {
                    const res = await fetch("/api/deleteP", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id }),
                    });
                    const result = await res.json();
                    if (result.stat === "okk") {
                        loadProducts();
                        loadStats();
                    }
                } catch (err) {
                    console.error(err);
                }
            });
        });
    }

    function openAddModal() {
        editingId = null;
        modalTitle.textContent = "Add New Plant";
        plantForm.reset();
        modal.style.display = "flex";
    }

    addPlantBtn.addEventListener("click", openAddModal);
    closeModalBtn.addEventListener("click", () => { modal.style.display = "none"; });
    cancelBtn.addEventListener("click", () => { modal.style.display = "none"; });
    window.addEventListener("click", (e) => {
        if (e.target === modal) modal.style.display = "none";
    });

    addBtn.addEventListener("click", async () => {
        const pn = document.getElementById("plantName").value.trim();
        const cat = document.getElementById("plantCategory").value;
        const p = document.getElementById("plantPrice").value;
        const qte = document.getElementById("plantStock").value;
        const desc = document.getElementById("plantDescription").value.trim();
        const url = document.getElementById("plantImageUrl").value.trim() || window.uploadedImg || "";

        if (!pn || !cat || !p || !qte) {
            alert("Please fill in all required fields.");
            return;
        }

        const endpoint = editingId ? "/api/editP" : "/api/addP";
        const body = editingId
            ? { id: editingId, pn, cat, p, qte, desc, url }
            : { pn, cat, p, qte, desc, url };

        try {
            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const stat = await res.json();
            if (stat.stat === "okk") {
                modal.style.display = "none";
                loadProducts();
                loadStats();
            } else {
                alert("Failed to save plant.");
            }
        } catch (err) {
            console.error(err);
            alert("An error occurred.");
        }
    });

    loadStats();
    loadProducts();
});
