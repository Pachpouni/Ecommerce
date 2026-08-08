document.addEventListener('DOMContentLoaded', () => {
    UI.waitForMotion(() => MotionUI.initPageAnimations());

    const template = document.getElementById('template-product-card');
    const container = document.getElementById('products-container');
    const searchInput = document.getElementById('product-search-input');
    const modalOverlay = document.getElementById('modalOverlay');
    const modal = modalOverlay.querySelector('.modal');
    const closeModalBtn = document.getElementById('closeModal');
    const cancelBtn = document.getElementById('cancelBtn');
    const addToCartBtn = document.getElementById('addToCartBtn');

    const modalImg = document.getElementById('modal-product-img');
    const modalName = document.getElementById('modal-product-name');
    const modalCat = document.getElementById('modal-product-cat');
    const modalPrice = document.getElementById('modal-product-price');
    const quantityInput = document.getElementById('quantityInput');

    let activeCategory = "";
    let activeSearch = "";
    let selectedProduct = null;
    let userId = null;

    const checkUser = async () => {
        try {
            const res = await fetch("/api/connected");
            const data = await res.json();
            userId = data.id;
        } catch (e) {
            console.error(e);
        }
    };
    checkUser();

    const loadProducts = async () => {
        try {
            const res = await fetch("/api/getProducts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ Cat: activeCategory, Search: activeSearch })
            });
            const data = await res.json();
            renderProducts(data.list);
        } catch (err) {
            console.error("Error fetching products:", err);
            UI.showToast("Failed to load products.", "error");
        }
    };

    const renderProducts = (products) => {
        container.querySelectorAll('.product-card:not(#template-product-card), .no-products-msg').forEach(el => el.remove());

        if (products.length === 0) {
            const noProducts = document.createElement('div');
            noProducts.className = 'no-products-msg empty-state';
            noProducts.style.gridColumn = '1 / -1';
            noProducts.innerHTML = '<i class="fas fa-search"></i><p>No plants found matching your criteria.</p>';
            container.appendChild(noProducts);
            return;
        }

        products.forEach((product, index) => {
            const card = template.cloneNode(true);
            card.removeAttribute('id');
            card.style.display = 'flex';
            card.setAttribute('data-animate', '');

            card.querySelector('img').src = product.img || 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80';
            card.querySelector('.product-category').textContent = product.cat;
            card.querySelector('.product-title').textContent = product.name;
            card.querySelector('.product-description').textContent = product.label || '';
            card.querySelector('.product-price').textContent = UI.formatPrice(product.price);

            card.addEventListener('click', () => {
                window.location.href = `/products/${product.id}`;
            });

            const cartBtn = card.querySelector('.add-to-cart');
            cartBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!userId) {
                    UI.showToast("Please log in to add items to your cart.", "info");
                    setTimeout(() => { window.location.href = "/login"; }, 1200);
                    return;
                }
                openCartModal(product);
            });

            container.appendChild(card);

            if (window.MotionUI) {
                window.MotionUI.animate(
                    card,
                    { opacity: [0, 1], y: [20, 0], scale: [0.97, 1] },
                    { delay: index * 0.06, duration: 0.4, easing: [0.22, 1, 0.36, 1] }
                );
            }
        });
    };

    const openCartModal = (product) => {
        selectedProduct = product;
        modalImg.src = product.img;
        modalName.textContent = product.name;
        modalCat.textContent = product.cat;
        modalPrice.textContent = UI.formatPrice(product.price);
        quantityInput.value = 1;
        modalOverlay.classList.add('active');
        if (window.MotionUI) {
            window.MotionUI.animateModalOpen(modalOverlay, modal);
        }
    };

    const closeModal = async () => {
        if (window.MotionUI) {
            await window.MotionUI.animateModalClose(modalOverlay, modal);
        }
        modalOverlay.classList.remove('active');
        selectedProduct = null;
    };

    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });

    document.getElementById('decreaseQty').addEventListener('click', () => {
        let val = parseInt(quantityInput.value);
        if (val > 1) quantityInput.value = val - 1;
    });

    document.getElementById('increaseQty').addEventListener('click', () => {
        let val = parseInt(quantityInput.value);
        if (val < 10 && val < selectedProduct.qte) {
            quantityInput.value = val + 1;
        } else if (selectedProduct && val >= selectedProduct.qte) {
            UI.showToast(`Only ${selectedProduct.qte} items left in stock.`, "error");
        }
    });

    addToCartBtn.addEventListener('click', async () => {
        if (!selectedProduct || !userId) return;
        const qte = parseInt(quantityInput.value);

        if (window.MotionUI) window.MotionUI.animateButtonPress(addToCartBtn);

        try {
            const res = await fetch("/api/addOrder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ u: userId, p: selectedProduct.id, q: qte })
            });
            const data = await res.json();

            if (data.status === "okk") {
                UI.showToast("Added to cart successfully!");
                await closeModal();
                const cartCountEl = document.getElementById("header-cart-count");
                if (cartCountEl) {
                    cartCountEl.textContent = parseInt(cartCountEl.textContent || 0) + 1;
                    if (window.MotionUI) window.MotionUI.animateCartBadge(cartCountEl);
                }
            } else if (data.status === "ordered") {
                UI.showToast("This plant is already in your cart.", "info");
                closeModal();
            } else if (data.status === "insufficient_stock") {
                UI.showToast("Not enough stock available.", "error");
            } else {
                UI.showToast("Could not add item to cart.", "error");
            }
        } catch (err) {
            console.error(err);
            UI.showToast("Error adding to cart.", "error");
        }
    });

    const filterGroup = document.getElementById('category-filter-group');
    filterGroup.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            filterGroup.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            activeCategory = e.target.getAttribute('data-category');
            loadProducts();
        }
    });

    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            activeSearch = e.target.value.trim();
            loadProducts();
        }, 300);
    });

    loadProducts();
});
