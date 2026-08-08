document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("orders-container");
    const template = document.getElementById("order-card-template");
    const emptyState = document.getElementById("empty-orders");
    let allOrders = [];

    document.querySelector(".back-link")?.addEventListener("click", (e) => {
        e.preventDefault();
        window.location.href = "/admin";
    });

    const statusClass = {
        placed: "status-placed",
        processing: "status-processing",
        done: "status-delivered",
    };

    function normalizeStatus(stat) {
        return (stat || "placed").toLowerCase();
    }

    function renderOrders(filter = "all") {
        container.querySelectorAll(".order-card:not(#order-card-template)").forEach((el) => el.remove());

        const filtered = filter === "all"
            ? allOrders
            : allOrders.filter((o) => normalizeStatus(o.stat) === filter.toLowerCase());

        if (filtered.length === 0) {
            emptyState.style.display = "block";
            return;
        }

        emptyState.style.display = "none";

        const grouped = {};
        filtered.forEach((order) => {
            if (!grouped[order.orderId]) grouped[order.orderId] = [];
            grouped[order.orderId].push(order);
        });

        Object.entries(grouped).forEach(([orderId, items]) => {
            const card = template.cloneNode(true);
            card.removeAttribute("id");
            card.style.display = "block";

            const first = items[0];
            const total = items.reduce((sum, i) => sum + i.price * i.oqte, 0);
            const status = first.stat || "placed";
            const statusKey = normalizeStatus(status);

            card.querySelector(".order-number").textContent = `Order #${orderId}`;
            card.querySelector(".order-status").textContent = statusKey === "processing" ? "Processing" : statusKey.charAt(0).toUpperCase() + statusKey.slice(1);
            card.querySelector(".order-status").className = `order-status ${statusClass[statusKey] || "status-placed"}`;
            card.querySelector(".order-total").textContent = `Total: ${total.toFixed(2)} dt`;
            card.querySelector(".customer-info").textContent = `${first.firstname} ${first.lastname} (${first.email})`;

            const itemsContainer = card.querySelector(".order-items");
            itemsContainer.innerHTML = "";

            items.forEach((item) => {
                const itemEl = document.createElement("div");
                itemEl.className = "order-item";
                itemEl.innerHTML = `
                    <div class="item-image">
                        <img src="${item.img || 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=80'}" alt="${item.name}">
                    </div>
                    <div class="item-details">
                        <div class="item-name">${item.name}</div>
                        <div class="item-price">${parseFloat(item.price).toFixed(2)} dt × ${item.oqte}</div>
                    </div>
                `;
                itemsContainer.appendChild(itemEl);
            });

            const statusSelect = card.querySelector(".status-select");
            statusSelect.value = status;
            statusSelect.addEventListener("change", async () => {
                try {
                    await fetch("/api/updateOrderStatus", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ orderId: parseInt(orderId), stat: statusSelect.value }),
                    });
                    const item = allOrders.find((o) => String(o.orderId) === String(orderId));
                    if (item) item.stat = statusSelect.value;
                } catch (err) {
                    console.error(err);
                }
            });

            container.appendChild(card);
        });
    }

    try {
        const res = await fetch("/api/getOrders");
        const result = await res.json();
        allOrders = result.orders || [];
        renderOrders();
    } catch (err) {
        console.error(err);
    }

    document.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", function () {
            document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
            this.classList.add("active");
            renderOrders(this.dataset.filter || "all");
        });
    });
});
