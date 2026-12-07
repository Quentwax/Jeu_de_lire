
const CART_KEY = "jeuDeLireCart";

// Récupérer le panier sauvegardé
export function getCart() {
    try {
        const savedCart = localStorage.getItem(CART_KEY);
        const cart = savedCart ? JSON.parse(savedCart) : [];

        return Array.isArray(cart) ? cart : [];
    } catch {
        return [];
    }
}

// Sauvegarder le panier
export function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// Ajouter un produit au panier
export function addToCart(product) {
    if (
        !product ||
        !product.id ||
        !Number.isFinite(Number(product.price)) ||
        Number(product.price) < 0
    ) {
        throw new Error("Les informations du produit sont invalides.");
    }

    const stock = Number(product.stock);

    if (!Number.isFinite(stock) || stock <= 0) {
        throw new Error("Ce produit n'est pas disponible.");
    }

    const cart = getCart();
    const existingProduct = cart.find(
        item => item.id === product.id
    );

    if (existingProduct) {
        if (existingProduct.quantity >= stock) {
            throw new Error("Stock maximum atteint.");
        }

        existingProduct.quantity++;
        existingProduct.stock = stock;
    } else {
        cart.push({
            id: product.id,
            name: product.name || "Produit sans nom",
            price: Number(product.price),
            image: product.image || "",
            quantity: 1,
            stock: stock
        });
    }

    saveCart(cart);
}

// Modifier la quantité
export function updateQuantity(productId, quantity) {
    const cart = getCart();
    const product = cart.find(item => item.id === productId);

    if (!product) return;

    const newQuantity = Math.floor(Number(quantity));

    if (!Number.isFinite(newQuantity)) return;

    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }

    product.quantity = Math.min(newQuantity, product.stock);
    saveCart(cart);
}

// Supprimer un produit
export function removeFromCart(productId) {
    const cart = getCart().filter(
        item => item.id !== productId
    );

    saveCart(cart);
}

// Vider le panier
export function clearCart() {
    localStorage.removeItem(CART_KEY);
}

// Calculer le nombre total d'articles
export function getCartCount() {
    return getCart().reduce(
        (total, item) => total + item.quantity,
        0
    );
}
