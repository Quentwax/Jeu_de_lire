
import { db } from "./firebase-config.js";
import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { addToCart } from "./cart.js";

// Éléments de la page
const addButton = document.getElementById("add-to-cart-button");
const status = document.querySelector("#product-status");
const productCard = document.querySelector("#product-card");

const image = document.querySelector("#product-image");
const category = document.querySelector("#product-category");
const name = document.querySelector("#product-name");
const detail = document.querySelector("#product-detail");
const description = document.querySelector("#product-description");
const tag = document.querySelector("#product-tag");
const price = document.querySelector("#product-price");
const stock = document.querySelector("#product-stock");

// Produit actuellement affiché
let currentProduct = null;

function showError(message) {
  status.textContent = message;
  productCard.hidden = true;

  if (addButton) {
    addButton.disabled = true;
  }
}

// Charger le produit depuis Firestore
async function loadProduct() {
  const productId = new URLSearchParams(
    window.location.search
  ).get("id");

  if (!productId) {
    showError("Aucun produit n'a été sélectionné.");
    return;
  }

  try {
    const productRef = doc(db, "products", productId);
    const productSnapshot = await getDoc(productRef);

    if (!productSnapshot.exists()) {
      showError("Ce produit n'existe pas ou n'est plus disponible.");
      return;
    }

    // Conserver l'identifiant Firestore avec les données
    currentProduct = {
      id: productSnapshot.id,
      ...productSnapshot.data()
    };

    const product = currentProduct;

    category.textContent = product.category ?? "";
    name.textContent = product.name ?? "Produit sans nom";
    detail.textContent = product.detail ?? "";
    description.textContent = product.description ?? "";

    const productPrice = Number(product.price);

    if (Number.isFinite(productPrice) && productPrice >= 0) {
      price.textContent = productPrice.toLocaleString("fr-FR", {
        style: "currency",
        currency: "EUR"
      });
    } else {
      price.textContent = "Prix indisponible";
    }

    const productStock = Number(product.stock);

    stock.textContent = Number.isFinite(productStock) && productStock > 0
      ? `En stock : ${product.stock}`
      : "Épuisé";

    stock.classList.toggle(
      "is-out-of-stock",
      !Number.isFinite(productStock) || productStock <= 0
    );

    if (product.tag) {
      tag.textContent = product.tag;
      tag.hidden = false;
    } else {
      tag.hidden = true;
    }

    if (product.image) {
      try {
        const imageUrl = new URL(
          product.image,
          window.location.href
        );

        if (["http:", "https:"].includes(imageUrl.protocol)) {
          image.src = imageUrl.href;
          image.alt = product.name ?? "Image du produit";
          image.hidden = false;
        } else {
          image.hidden = true;
        }
      } catch {
        image.hidden = true;
      }
    } else {
      image.hidden = true;
    }

    productCard.hidden = false;
    status.textContent = "";

    // Activer le bouton seulement si le produit est en stock
    if (addButton) {
      addButton.disabled = !Number.isFinite(productStock)
        || productStock <= 0;
    }

  } catch (error) {
    console.error("Erreur lors du chargement du produit :", error);
    showError(
      "Impossible de charger ce produit. Veuillez vérifier le lien."
    );
  }
}

// Ajouter le produit au panier
if (addButton) {
  addButton.addEventListener("click", () => {
    if (!currentProduct) {
      status.textContent = "Le produit n'est pas encore chargé.";
      return;
    }

    try {
      addToCart(currentProduct);
      status.textContent = "Produit ajouté au panier !";
      addButton.textContent = "Ajouter à nouveau";
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

loadProduct();
