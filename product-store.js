import { ADMIN_EMAIL, db } from "./firebase-config.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const PRODUCTS = "products";

export function isAdmin(user) {
  return Boolean(
    user &&
    user.emailVerified &&
    user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

export function subscribeToProducts(onProducts, onError) {
  return onSnapshot(
    collection(db, PRODUCTS),
    snapshot => {
      const products = snapshot.docs.map(product => ({ id: product.id, ...product.data() }));
      onProducts(products);
    },
    onError
  );
}

function validateProduct(product) {
  if (!product.name || !product.name.trim()) throw new Error("Le nom du produit est obligatoire.");
  if (typeof product.category !== "string" || !product.category.trim() || product.category.trim().length > 60) {
    throw new Error("La catégorie doit contenir entre 1 et 60 caractères.");
  }
  if (!Number.isFinite(product.price) || product.price <= 0 || product.price > 100000) {
    throw new Error("Le prix doit être compris entre 0 et 100 000 €.");
  }
  if (!Number.isInteger(product.stock) || product.stock < 0 || product.stock > 100000) {
    throw new Error("Le stock doit être un entier entre 0 et 100 000.");
  }
  if (!product.detail || !product.detail.trim()) throw new Error("Le détail du produit est obligatoire.");
  if (!product.description || !product.description.trim()) throw new Error("La description du produit est obligatoire.");
  if (product.name.length > 100 || product.detail.length > 100 || product.description.length > 1000) {
    throw new Error("Un champ du produit dépasse la longueur maximale autorisée.");
  }
  if ((product.image ?? "").length > 500 || (product.tag ?? "").length > 30) {
    throw new Error("L’URL de l’image ou l’étiquette est trop longue.");
  }
  if (product.image) {
    let imageUrl;
    try {
      imageUrl = new URL(product.image);
    } catch {
      throw new Error("L’URL de l’image est invalide.");
    }
    if (!["http:", "https:"].includes(imageUrl.protocol)) {
      throw new Error("L’image doit utiliser une URL HTTP ou HTTPS.");
    }
  }
}

export async function createProduct(product) {
  validateProduct(product);
  const reference = await addDoc(collection(db, PRODUCTS), product);
  return { ...product, id: reference.id };
}

export async function updateProduct(id, product) {
  validateProduct(product);
  await updateDoc(doc(db, PRODUCTS, id), product);
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, PRODUCTS, id));
}
