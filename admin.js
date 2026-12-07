
import { auth, ADMIN_EMAIL } from "./firebase-config.js";

import {
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup,
    signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    createProduct,
    updateProduct,
    deleteProduct,
    isAdmin,
    subscribeToProducts
} from "./product-store.js";


// ==================================================
// 1. RÉCUPÉRATION DES ÉLÉMENTS HTML
// ==================================================

const productForm = document.querySelector("#productForm");
const categorySelect = document.querySelector("#productCategory");
const categoryFields = document.querySelector("#categoryFields");
const categorySuggestions = document.querySelector("#productCategoryOptions");
const addCategoryDetailButton = document.querySelector("#addCategoryDetail");

const adminMessage = document.querySelector("#adminMessage");
const adminProductList = document.querySelector("#adminProductList");
const productCount = document.querySelector("#productCount");

const loginSection = document.querySelector("#adminLoginSection");
const adminWorkspace = document.querySelector("#adminWorkspace");

const googleSignInButton = document.querySelector("#adminGoogleSignIn");
const signOutButton = document.querySelector("#adminSignOut");

const loginMessage = document.querySelector("#loginMessage");

const cancelEditButton = document.querySelector("#cancelProductEdit");

const yearElement = document.querySelector("#year");
const adminAllowedEmail = document.querySelector("#adminAllowedEmail");
const adminUserEmail = document.querySelector("#adminUserEmail");

function showAdminMessage(message, type = "") {
    adminMessage.textContent = message;
    adminMessage.classList.toggle("success", type === "success");
    adminMessage.classList.toggle("error", type === "error");
}


// ==================================================
// 2. CARACTÉRISTIQUES DES CATÉGORIES
// ==================================================

const categoryFieldsByCategory = {

    "Mangas": [
        { name: "tome", label: "Tome", type: "number" },
        { name: "auteur", label: "Auteur", type: "text" },
        { name: "editeur", label: "Éditeur", type: "text" },
        { name: "langue", label: "Langue", type: "text" },
        { name: "collection", label: "Collection", type: "text" }
    ],

    "TCG": [
        { name: "extension", label: "Extension", type: "text" },
        { name: "langue", label: "Langue", type: "text" },
        { name: "typeProduit", label: "Type de produit", type: "text" }
    ],

    "Jeux de société": [
        { name: "joueursMin", label: "Joueurs minimum", type: "number" },
        { name: "joueursMax", label: "Joueurs maximum", type: "number" },
        { name: "dureeMoyenne", label: "Durée moyenne (minutes)", type: "number" },
        { name: "ageMinimum", label: "Âge minimum", type: "number" },
        { name: "editeur", label: "Éditeur", type: "text" },
        { name: "typeJeu", label: "Type de jeu", type: "text" }
    ],

    "Jeux vidéo": [
        { name: "plateforme", label: "Plateforme", type: "text" },
        { name: "pegi", label: "PEGI", type: "text" },
        { name: "genre", label: "Genre", type: "text" },
        { name: "edition", label: "Édition", type: "text" },
        { name: "format", label: "Format", type: "text" },
        { name: "editeur", label: "Éditeur", type: "text" }
    ]

};


// ==================================================
// 3. GÉNÉRATION DES CHAMPS SELON LA CATÉGORIE
// ==================================================

function appendCustomDetailField(key = "", value = "") {
    const container = document.createElement("div");
    const id = `custom-detail-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    container.className = "category-field category-field--custom";

    const keyLabel = document.createElement("label");
    keyLabel.htmlFor = `${id}-key`;
    keyLabel.textContent = "Nom de la caractéristique";

    const keyInput = document.createElement("input");
    keyInput.id = `${id}-key`;
    keyInput.type = "text";
    keyInput.maxLength = 60;
    keyInput.placeholder = "Ex. Matériau";
    keyInput.value = key;
    keyInput.dataset.customDetailName = "";

    const valueLabel = document.createElement("label");
    valueLabel.htmlFor = `${id}-value`;
    valueLabel.textContent = "Valeur";

    const valueInput = document.createElement("input");
    valueInput.id = `${id}-value`;
    valueInput.type = "text";
    valueInput.maxLength = 200;
    valueInput.placeholder = "Ex. Édition limitée";
    valueInput.value = value;
    valueInput.dataset.customDetailValue = "";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "category-detail-remove";
    removeButton.textContent = "Supprimer";
    removeButton.addEventListener("click", () => container.remove());

    container.append(keyLabel, keyInput, valueLabel, valueInput, removeButton);
    categoryFields.appendChild(container);
}

function displayCategoryFields(category, details = {}) {
    categoryFields.replaceChildren();

    const fields = Object.prototype.hasOwnProperty.call(categoryFieldsByCategory, category)
        ? categoryFieldsByCategory[category]
        : [];
    const knownKeys = new Set(fields.map(field => field.name));

    fields.forEach(field => {
        const container = document.createElement("div");
        container.className = "category-field";

        const input = document.createElement("input");
        input.type = field.type;
        input.name = field.name;
        input.dataset.detailKey = field.name;
        input.id = `category-detail-${field.name}`;
        input.value = details[field.name] ?? "";

        const label = document.createElement("label");
        label.htmlFor = input.id;
        label.textContent = field.label;

        if (field.type === "number") {
            input.min = "0";
            input.step = "1";
        }

        container.append(label, input);
        categoryFields.appendChild(container);
    });

    Object.entries(details).forEach(([key, value]) => {
        if (!knownKeys.has(key)) {
            appendCustomDetailField(key, String(value));
        }
    });

    addCategoryDetailButton.hidden = !category.trim();
}

categorySelect.addEventListener("change", () => {
    try {
        displayCategoryFields(categorySelect.value, getCategoryDetails());
        showAdminMessage("");
    } catch (error) {
        showAdminMessage(error.message, "error");
    }
});

addCategoryDetailButton.addEventListener("click", () => {
    appendCustomDetailField();
});


// ==================================================
// 4. RÉCUPÉRATION DES CARACTÉRISTIQUES
// ==================================================

function getCategoryDetails() {

    const details = {};

    const inputs = categoryFields.querySelectorAll("[data-detail-key]");

    inputs.forEach(input => {
        const key = input.dataset.detailKey;
        let value = input.value.trim();
        if (value === "") return;
        if (input.type === "number") value = Number(value);
        details[key] = value;
    });

    const customRows = categoryFields.querySelectorAll(".category-field--custom");
    const usedKeys = new Set(Object.keys(details).map(key => key.toLocaleLowerCase("fr")));

    customRows.forEach(row => {
        const key = row.querySelector("[data-custom-detail-name]").value.trim();
        const value = row.querySelector("[data-custom-detail-value]").value.trim();
        if (!key && !value) return;
        if (!key) throw new Error("Indique le nom de chaque caractéristique personnalisée.");
        if (usedKeys.has(key.toLocaleLowerCase("fr"))) {
            throw new Error(`La caractéristique « ${key} » est présente plusieurs fois.`);
        }
        usedKeys.add(key.toLocaleLowerCase("fr"));
        if (value) details[key] = value;
    });

    return details;

}


// ==================================================
// 5. CONSTRUCTION DE L'OBJET PRODUIT
// ==================================================

function getProductData() {

    const formData = new FormData(productForm);

    const details = getCategoryDetails();

    return {

        name: formData.get("name")?.trim() || document.querySelector("#productName").value.trim(),

        category: categorySelect.value.trim(),

        price: Number(formData.get("price")),

        detail: formData.get("detail")?.trim() || "",

        description: formData.get("description")?.trim() || "",

        image: formData.get("image")?.trim() || "",

        tag: formData.get("tag")?.trim() || "",

        stock: Number(formData.get("stock") ?? document.querySelector("#productStock").value),

        details: details

    };

}


// ==================================================
// 6. AJOUT ET MODIFICATION D'UN PRODUIT
// ==================================================

let editingProductId = null;

productForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    try {

        const product = getProductData();

        if (!product.name || !product.category) {
            throw new Error("Le nom et la catégorie sont obligatoires.");
        }

        if (!Number.isFinite(product.price) || product.price <= 0 || product.price > 100000) {
            throw new Error("Le prix doit être supérieur à 0 et ne pas dépasser 100 000 €.");
        }

        if (!Number.isInteger(product.stock) || product.stock < 0 || product.stock > 100000) {
            throw new Error("Le stock doit être un entier entre 0 et 100 000.");
        }

        if (editingProductId) {

            await updateProduct(editingProductId, product);

            showAdminMessage("Produit modifié avec succès !", "success");

        } else {

            await createProduct(product);

            showAdminMessage("Produit ajouté avec succès !", "success");

        }

        resetProductForm();

    } catch (error) {

        console.error(error);

        showAdminMessage("Erreur : " + error.message, "error");

    }

});


// ==================================================
// 7. REMISE À ZÉRO DU FORMULAIRE
// ==================================================

function resetProductForm() {

    productForm.reset();

    categoryFields.innerHTML = "";
    addCategoryDetailButton.hidden = true;

    editingProductId = null;

    const submitButton = productForm.querySelector('[type="submit"]');

    if (submitButton) {
        submitButton.textContent = "Ajouter au catalogue";
    }

    if (cancelEditButton) {
        cancelEditButton.hidden = true;
    }

}


// Annuler une modification.

cancelEditButton?.addEventListener("click", () => {

    resetProductForm();

    showAdminMessage("");

});


// ==================================================
// 8. PRÉPARATION DE LA MODIFICATION
// ==================================================

function editProduct(product) {

    editingProductId = product.id;

    productForm.reset();

    document.querySelector("#productName").value = product.name ?? "";

    categorySelect.value = product.category ?? "";

    const priceInput = productForm.elements.namedItem("price");
    const detailInput = productForm.elements.namedItem("detail");
    const descriptionInput = productForm.elements.namedItem("description");
    const imageInput = productForm.elements.namedItem("image");
    const tagInput = productForm.elements.namedItem("tag");
    const stockInput = document.querySelector("#productStock");

    if (priceInput) priceInput.value = product.price ?? "";
    if (detailInput) detailInput.value = product.detail ?? "";
    if (descriptionInput) descriptionInput.value = product.description ?? "";
    if (imageInput) imageInput.value = product.image ?? "";
    if (tagInput) tagInput.value = product.tag ?? "";
    if (stockInput) stockInput.value = product.stock ?? 0;

    displayCategoryFields(product.category ?? "", product.details ?? {});

    const submitButton = productForm.querySelector('[type="submit"]');

    if (submitButton) {
        submitButton.textContent = "Enregistrer les modifications";
    }

    if (cancelEditButton) {
        cancelEditButton.hidden = false;
    }

    showAdminMessage("Modification du produit : " + product.name);

    productForm.scrollIntoView({ behavior: "smooth" });

}


// ==================================================
// 9. SUPPRESSION D'UN PRODUIT
// ==================================================

async function removeProduct(product) {

    const confirmation = window.confirm(
        `Veux-tu vraiment supprimer "${product.name}" ?`
    );

    if (!confirmation) return;

    try {

        await deleteProduct(product.id);

        showAdminMessage("Produit supprimé avec succès !", "success");

        if (editingProductId === product.id) {
            resetProductForm();
        }

    } catch (error) {

        console.error(error);

        showAdminMessage("Erreur lors de la suppression : " + error.message, "error");

    }

}


// ==================================================
// 10. AFFICHAGE DE LA LISTE DES PRODUITS
// ==================================================

function displayProducts(products) {

    adminProductList.innerHTML = "";
    updateCategorySuggestions(products);

    if (productCount) {
        productCount.textContent = products.length;
    }

    if (products.length === 0) {

        adminProductList.textContent = "Aucun produit enregistré.";

        return;

    }

    products.forEach(product => {

        const article = document.createElement("article");

        article.classList.add("admin-product-item");

        const title = document.createElement("strong");
        title.textContent = product.name;

        const summary = document.createElement("span");
        summary.textContent = `${product.category} · ${Number(product.price).toFixed(2)} € · Stock : ${product.stock}`;
        const productInfo = document.createElement("div");
        productInfo.append(title, summary);

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "admin-edit-button";
        editButton.textContent = "Modifier";

        editButton.addEventListener("click", () => {
            editProduct(product);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "admin-delete-button";
        deleteButton.textContent = "Supprimer";

        deleteButton.addEventListener("click", () => {
            removeProduct(product);
        });

        const actions = document.createElement("div");
        actions.className = "admin-product-actions";
        actions.append(editButton, deleteButton);
        article.append(productInfo, actions);

        adminProductList.appendChild(article);

    });

}


function updateCategorySuggestions(products) {
    const categories = new Set(Object.keys(categoryFieldsByCategory));
    products.forEach(product => {
        if (typeof product.category === "string" && product.category.trim()) {
            categories.add(product.category.trim());
        }
    });

    categorySuggestions.replaceChildren(
        ...[...categories]
            .sort((first, second) => first.localeCompare(second, "fr"))
            .map(category => {
                const option = document.createElement("option");
                option.value = category;
                return option;
            })
    );
}


// ==================================================
// 11. CONNEXION ADMINISTRATEUR GOOGLE
// ==================================================

const googleProvider = new GoogleAuthProvider();

googleSignInButton?.addEventListener("click", async () => {

    try {

        loginMessage.textContent = "Connexion en cours...";

        await signInWithPopup(auth, googleProvider);

    } catch (error) {

        console.error(error);

        loginMessage.textContent = "Erreur de connexion : " + error.message;

    }

});


// ==================================================
// 12. DÉCONNEXION
// ==================================================

signOutButton?.addEventListener("click", async () => {

    try {

        await signOut(auth);

    } catch (error) {

        console.error(error);

    }

});


// ==================================================
// 13. VÉRIFICATION DE L'UTILISATEUR
// ==================================================

let unsubscribeProducts = null;

onAuthStateChanged(auth, async (user) => {

    if (unsubscribeProducts) {
        unsubscribeProducts();
        unsubscribeProducts = null;
    }

    if (!user) {

        loginSection.hidden = false;
        adminWorkspace.hidden = true;

        if (adminUserEmail) {
            adminUserEmail.textContent = "";
        }

        return;

    }

    if (!isAdmin(user)) {

        loginMessage.textContent = "Ce compte n'est pas autorisé.";

        await signOut(auth);

        return;

    }

    loginSection.hidden = true;
    adminWorkspace.hidden = false;

    if (adminUserEmail) {
        adminUserEmail.textContent = user.email;
    }

    if (adminAllowedEmail) {
        adminAllowedEmail.textContent = ADMIN_EMAIL;
    }

    // Écoute les changements de la collection products.

    unsubscribeProducts = subscribeToProducts(displayProducts);

});


// ==================================================
// 14. ANNÉE AUTOMATIQUE DANS LE FOOTER
// ==================================================

if (yearElement) {

    yearElement.textContent = new Date().getFullYear();

}
