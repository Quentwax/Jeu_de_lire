
import {
    getCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    getCartCount
} from "./cart.js";

const cartItems = document.getElementById("cart-items");
const cartEmpty = document.getElementById("cart-empty");
const cartContent = document.getElementById("cart-content");
const cartCount = document.getElementById("cart-count");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartTotal = document.getElementById("cart-total");
const cartStatus = document.getElementById("cart-status");
const clearCartButton = document.getElementById("clear-cart");
const checkoutButton = document.getElementById("checkout-button");

const formatPrice = price =>
    new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: "EUR"
    }).format(price);

// Éviter d'interpréter le texte d'un produit comme du HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function renderCart() {
    const cart = getCart();

    cartCount.textContent = getCartCount();
    cartItems.replaceChildren();

    cartEmpty.hidden = cart.length > 0;
    cartContent.hidden = cart.length === 0;

    let subtotal = 0;

    cart.forEach(item => {
        const quantity = Number(item.quantity);
        const price = Number(item.price);

        subtotal += price * quantity;

        const article = document.createElement("article");
        article.className = "cart-item";

        const imageHTML = item.image
            ? `<img src="${escapeHTML(item.image)}"
                    alt="${escapeHTML(item.name)}"
                    width="180"
                    class="cart-item-image">`
            : "";

        article.innerHTML = `
            <div class="cart-item-image-container">
                ${imageHTML}
            </div>

            <div class="cart-item-info">
                <h2 class="cart-item-name">${escapeHTML(item.name)}</h2>

                <p class="cart-item-price">
                    <span>Prix unitaire</span>
                    <strong>${formatPrice(price)}</strong>
                </p>

                <label class="cart-item-quantity">
                    <span>Quantité</span>
                    <input
                        type="number"
                        class="cart-quantity"
                        min="1"
                        max="${Number(item.stock)}"
                        value="${quantity}"
                        data-id="${escapeHTML(item.id)}"
                    >
                </label>

                <p class="cart-item-subtotal">
                    <span>Sous-total</span>
                    <strong>${formatPrice(price * quantity)}</strong>
                </p>

                <div class="cart-item-actions">
                    <button
                        type="button"
                        class="remove-item"
                        data-id="${escapeHTML(item.id)}"
                    >
                        Supprimer
                    </button>
                </div>
            </div>
        `;

        cartItems.appendChild(article);
    });

    cartSubtotal.textContent = formatPrice(subtotal);
    cartTotal.textContent = formatPrice(subtotal);

    checkoutButton.disabled = cart.length === 0;
}

// Modifier une quantité
cartItems.addEventListener("change", event => {
    if (!event.target.matches(".cart-quantity")) return;

    const productId = event.target.dataset.id;
    const quantity = Number(event.target.value);

    if (!Number.isInteger(quantity) || quantity < 1) {
        cartStatus.textContent = "Saisis une quantité valide.";
        renderCart();
        return;
    }

    updateQuantity(productId, quantity);
    cartStatus.textContent = "Panier mis à jour.";
    renderCart();
});

// Supprimer un produit
cartItems.addEventListener("click", event => {
    const button = event.target.closest(".remove-item");

    if (!button) return;

    removeFromCart(button.dataset.id);
    cartStatus.textContent = "Article supprimé.";
    renderCart();
});

// Vider le panier
clearCartButton.addEventListener("click", () => {
    clearCart();
    cartStatus.textContent = "Le panier a été vidé.";
    renderCart();
});

// Pour le moment, le paiement n'est pas implémenté.
checkoutButton.addEventListener("click", () => {
    cartStatus.textContent =
        "La commande sera disponible lorsque le paiement sera configuré.";
});

renderCart();
