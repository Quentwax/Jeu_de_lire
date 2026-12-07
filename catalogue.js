import { subscribeToProducts } from "./product-store.js";

const form = document.querySelector("#catalogue-products-filters");
const categoryFilter = document.querySelector("#product-category");
const sortFilter = document.querySelector("#product-sort");
const searchInput = document.querySelector("#site-search");
const productGrid = document.querySelector("#catalogue-products");
const status = document.querySelector("#catalogue-status");
let allProducts = [];
searchInput.value = new URLSearchParams(window.location.search).get("q") ?? "";

function updateCategoryOptions(products) {
  const selectedCategory = categoryFilter.value;
  const builtInCategories = new Set(["Mangas", "TCG", "Jeux de société", "Jeux vidéo"]);
  const categories = [...new Set(
    products.map(product => product.category).filter(category => typeof category === "string" && category.trim())
  )].sort((first, second) => first.localeCompare(second, "fr"));

  const allCategoriesOption = categoryFilter.options[0];
  categoryFilter.replaceChildren(allCategoriesOption);
  categories.forEach(category => {
    if (builtInCategories.has(category)) return;
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.append(option);
  });

  if (Array.from(categoryFilter.options).some(option => option.value === selectedCategory)) {
    categoryFilter.value = selectedCategory;
  }
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "catalogue-product";
  card.tabIndex = 0;
  card.setAttribute("role", "link");

  if (product.image) {
    const imageUrl = new URL(product.image, window.location.href);
    if (["http:", "https:"].includes(imageUrl.protocol)) {
      const image = document.createElement("img");
      image.src = imageUrl.href;
      image.alt = product.name;
      image.loading = "lazy";
      card.append(image);
    }
  }

  const content = document.createElement("div");
  content.className = "catalogue-product__content";
  const category = document.createElement("span");
  category.className = "catalogue-product__category";
  category.textContent = product.category;

  const title = document.createElement("h3");
  title.textContent = product.name;

    const detail = document.createElement("p");
  detail.className = "catalogue-product__detail";
  detail.textContent = product.detail;

  const footer = document.createElement("div");
  footer.className = "catalogue-product__footer";
  const price = document.createElement("strong");
  price.textContent = Number(product.price).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR"
  });
  const stock = document.createElement("span");
  stock.textContent = product.stock > 0 ? `En stock : ${product.stock}` : "Épuisé";
  if (product.stock === 0) stock.classList.add("is-out-of-stock");
  footer.append(price, stock);

  content.append(category, title, detail);
  if (product.tag) {
    const tag = document.createElement("span");
    tag.className = "catalogue-product__tag";
    tag.textContent = product.tag;
    content.append(tag);
  }
content.append(footer);
card.append(content);

function openProduct() {
  window.location.href = `produit.html?id=${encodeURIComponent(product.id)}`;
}

card.addEventListener("click", openProduct);

card.addEventListener("keydown", event => {
  if (event.target !== card) return;

  if (event.key === "Enter") {
    openProduct();
  }
});

return card;
}

function renderProducts() {
  const category = categoryFilter.value;
  const sort = sortFilter.value;
  const search = searchInput.value.trim().toLocaleLowerCase("fr");

  let products = allProducts.filter(product => {
    const matchesCategory = !category || product.category === category;
    const searchableText = `${product.name} ${product.category} ${product.detail} ${product.description} ${product.tag ?? ""}`
      .toLocaleLowerCase("fr");
    return matchesCategory && searchableText.includes(search);
  });

  products = products.slice().sort((first, second) => {
    if (sort === "price-ascending") return Number(first.price) - Number(second.price);
    if (sort === "price-descending") return Number(second.price) - Number(first.price);
    return first.name.localeCompare(second.name, "fr");
  });

  productGrid.replaceChildren(...products.map(createProductCard));
  status.textContent = products.length
    ? `${products.length} produit${products.length > 1 ? "s" : ""} trouvé${products.length > 1 ? "s" : ""}.`
    : "Aucun produit ne correspond à votre recherche.";
  status.classList.remove("catalogue-status--error");
}

form.addEventListener("change", renderProducts);
form.addEventListener("reset", () => window.setTimeout(renderProducts, 0));
searchInput.addEventListener("input", renderProducts);

subscribeToProducts(
  products => {
    allProducts = products;
    updateCategoryOptions(products);
    renderProducts();
  },
  error => {
    status.textContent = `Impossible de charger le catalogue : ${error.message}`;
    status.classList.add("catalogue-status--error");
  }
);
