const API_BASE_URL = "http://localhost:8080/api";
const USUARIO_ACTUAL_ID = 1;
const CART_STORAGE_KEY = "obsidian_cart";
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80";

let productosCache = [];
let categoriaActivaId = null;

document.addEventListener("DOMContentLoaded", () => {
  inicializarEventos();
  cargarCategorias();
  cargarProductos();
  cargarPedidos();
  updateCartUI();
});

function inicializarEventos() {
  document.getElementById("btn-refrescar").addEventListener("click", () => {
    document.getElementById("buscador-productos").value = "";
    cargarProductos(categoriaActivaId);
  });

  document.getElementById("btn-refrescar-pedidos").addEventListener("click", cargarPedidos);

  document.getElementById("buscador-productos").addEventListener("input", (e) => {
    const termino = e.target.value.trim().toLowerCase();
    const filtrados = productosCache.filter((p) =>
      p.nombre.toLowerCase().includes(termino)
    );
    renderProductos(filtrados);
  });

  document.getElementById("vaciar-carrito").addEventListener("click", () => {
    localStorage.removeItem(CART_STORAGE_KEY);
    ocultarErrorCarrito();
    updateCartUI();
  });

  document.getElementById("realizar-compra").addEventListener("click", realizarPedido);
  document.getElementById("form-producto").addEventListener("submit", crearProducto);

  // Abrir / cerrar sidebar en pantallas pequeñas
  const sidebar = document.getElementById("cart-sidebar");
  const overlay = document.getElementById("cart-overlay");
  const toggleCart = (abrir) => {
    sidebar.classList.toggle("open", abrir);
    overlay.classList.toggle("active", abrir);
  };

  document.getElementById("open-cart").addEventListener("click", () => {
    toggleCart(!sidebar.classList.contains("open"));
  });
  document.getElementById("close-cart").addEventListener("click", () => toggleCart(false));
  overlay.addEventListener("click", () => toggleCart(false));
}

function mostrarAlertaGlobal(mensaje, tipo = "danger") {
  const container = document.getElementById("api-alert-container");
  container.innerHTML = `
    <div class="alert alert-${tipo} alert-dismissible fade show" role="alert">
      ${mensaje}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Cerrar"></button>
    </div>
  `;
}

function mostrarErrorCarrito(mensaje) {
  const box = document.getElementById("cart-error");
  box.textContent = mensaje;
  box.classList.remove("d-none");
}

function ocultarErrorCarrito() {
  const box = document.getElementById("cart-error");
  box.textContent = "";
  box.classList.add("d-none");
}

async function extraerMensajeError(response, fallback) {
  try {
    const data = await response.json();
    if (data.detalles && typeof data.detalles === "object") {
      return Object.values(data.detalles).join(" | ");
    }
    return data.mensaje || data.error || fallback;
  } catch {
    return fallback;
  }
}

/* ==================== CATEGORÍAS ==================== */

async function cargarCategorias() {
  try {
    const response = await fetch(`${API_BASE_URL}/categorias`);
    if (!response.ok) {
      throw new Error(await extraerMensajeError(response, "No se pudieron cargar las categorías"));
    }
    const categorias = await response.json();
    renderCategorias(categorias);
    poblarSelectCategorias(categorias);
  } catch (error) {
    console.error("Error al cargar categorías:", error);
  }
}

function renderCategorias(categorias) {
  const bar = document.getElementById("categorias-bar");
  bar.innerHTML = "";

  const btnTodas = document.createElement("button");
  btnTodas.className = `btn btn-obsidian-outline btn-sm ${categoriaActivaId === null ? "active" : ""}`;
  btnTodas.textContent = "Todas";
  btnTodas.addEventListener("click", () => {
    categoriaActivaId = null;
    cargarProductos(null);
    marcarCategoriaActiva(btnTodas);
  });
  bar.appendChild(btnTodas);

  categorias.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = `btn btn-obsidian-outline btn-sm ${categoriaActivaId === cat.id ? "active" : ""}`;
    btn.textContent = cat.nombre;
    btn.addEventListener("click", () => {
      categoriaActivaId = cat.id;
      cargarProductos(cat.id);
      marcarCategoriaActiva(btn);
    });
    bar.appendChild(btn);
  });
}

function marcarCategoriaActiva(botonSeleccionado) {
  document.querySelectorAll("#categorias-bar button").forEach((b) => b.classList.remove("active"));
  botonSeleccionado.classList.add("active");
}

function poblarSelectCategorias(categorias) {
  const select = document.getElementById("prod-categoria");
  select.innerHTML = "";
  categorias.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat.id;
    option.textContent = cat.nombre;
    select.appendChild(option);
  });
}

/* ==================== PRODUCTOS ==================== */

async function cargarProductos(categoriaId = null) {
  const container = document.getElementById("productos-container");
  container.innerHTML = '<p class="text-muted-obsidian">Cargando catálogo...</p>';

  const url = categoriaId
    ? `${API_BASE_URL}/productos?categoriaId=${categoriaId}`
    : `${API_BASE_URL}/productos`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(await extraerMensajeError(response, "Error al consultar productos"));
    }
    productosCache = await response.json();
    renderProductos(productosCache);
  } catch (error) {
    console.error("Error al obtener productos:", error);
    container.innerHTML = "";
    mostrarAlertaGlobal(
      `No se pudo conectar con la API (${error.message}). Verificá que Spring Boot esté corriendo en el puerto 8080.`
    );
  }
}

function renderProductos(lista) {
  const container = document.getElementById("productos-container");
  container.innerHTML = "";

  if (!lista || lista.length === 0) {
    container.innerHTML =
      '<p class="text-muted-obsidian">No hay productos disponibles para esta selección.</p>';
    return;
  }

  lista.forEach((producto) => {
    const descripcion = producto.descripcion || "Pieza exclusiva de la colección Obsidian.";
    const palabras = descripcion.split(" ");
    const esLarga = palabras.length > 9;
    const corta = esLarga ? palabras.slice(0, 9).join(" ") + "..." : descripcion;

    const categoriaNombre = producto.categoria ? producto.categoria.nombre : "Sin categoría";
    const imagen = producto.imagenUrl || FALLBACK_IMAGE;

    let stockClass = "";
    if (producto.stock === 0) stockClass = "no-stock";
    else if (producto.stock <= 3) stockClass = "low-stock";

    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <img src="${imagen}" alt="${producto.nombre}" onerror="this.src='${FALLBACK_IMAGE}'" />
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="category-pill">${categoriaNombre}</span>
          <small class="text-muted-obsidian">ID #${producto.id}</small>
        </div>

        <h5 class="card-title mb-1">${producto.nombre}</h5>

        <p class="card-text small text-muted-obsidian short-description mb-1">${corta}</p>
        <p class="card-text small text-muted-obsidian full-description mb-1 d-none">${descripcion}</p>
        ${
          esLarga
            ? '<button type="button" class="btn-toggle-desc mb-2">Ver descripción</button>'
            : ""
        }

        <div class="mt-auto pt-2">
          <div class="d-flex justify-content-between align-items-baseline mb-2">
            <span class="product-price">$${Number(producto.precio).toFixed(2)}</span>
            <span class="stock-pill ${stockClass}">
              ${producto.stock > 0 ? `Stock: ${producto.stock}` : "Sin stock"}
            </span>
          </div>

          <div class="d-flex gap-2">
            <button
              type="button"
              class="btn btn-obsidian btn-sm flex-grow-1 btn-add-cart"
              ${producto.stock === 0 ? "disabled" : ""}
            >
              ${producto.stock === 0 ? "Agotado" : "Agregar al carrito"}
            </button>
            <button
              type="button"
              class="btn btn-obsidian-outline btn-sm btn-delete-prod"
              title="Eliminar producto"
            >
              ✕
            </button>
          </div>
        </div>
      </div>
    `;

    const toggleBtn = card.querySelector(".btn-toggle-desc");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const shortEl = card.querySelector(".short-description");
        const fullEl = card.querySelector(".full-description");
        const mostrandoCompleta = !fullEl.classList.contains("d-none");
        fullEl.classList.toggle("d-none", mostrandoCompleta);
        shortEl.classList.toggle("d-none", !mostrandoCompleta);
        toggleBtn.textContent = mostrandoCompleta ? "Ver descripción" : "Ocultar descripción";
      });
    }

    const addBtn = card.querySelector(".btn-add-cart");
    addBtn.addEventListener("click", () => addToCart(producto, addBtn));

    const deleteBtn = card.querySelector(".btn-delete-prod");
    deleteBtn.addEventListener("click", () => eliminarProducto(producto.id, producto.nombre));

    container.appendChild(card);
  });
}

async function crearProducto(e) {
  e.preventDefault();
  const errorBox = document.getElementById("form-producto-error");
  errorBox.classList.add("d-none");

  const payload = {
    nombre: document.getElementById("prod-nombre").value.trim(),
    descripcion: document.getElementById("prod-descripcion").value.trim(),
    precio: parseFloat(document.getElementById("prod-precio").value),
    stock: parseInt(document.getElementById("prod-stock").value, 10),
    categoriaId: parseInt(document.getElementById("prod-categoria").value, 10),
    imagenUrl: document.getElementById("prod-imagen").value.trim() || FALLBACK_IMAGE,
  };

  try {
    const response = await fetch(`${API_BASE_URL}/productos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(await extraerMensajeError(response, "No se pudo crear el producto"));
    }

    document.getElementById("form-producto").reset();
    const modal = bootstrap.Modal.getInstance(document.getElementById("agregarProductoModal"));
    if (modal) modal.hide();

    mostrarAlertaGlobal(`Producto "${payload.nombre}" creado correctamente.`, "success");
    cargarProductos(categoriaActivaId);
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove("d-none");
  }
}

async function eliminarProducto(id, nombre) {
  if (!confirm(`¿Seguro que querés eliminar "${nombre}" del catálogo?`)) return;

  try {
    const response = await fetch(`${API_BASE_URL}/productos/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error(
        await extraerMensajeError(
          response,
          "No se pudo eliminar (puede estar asociado a un pedido existente)."
        )
      );
    }

    mostrarAlertaGlobal(`Producto "${nombre}" eliminado.`, "info");
    cargarProductos(categoriaActivaId);
  } catch (error) {
    mostrarAlertaGlobal(error.message, "danger");
  }
}

/* ==================== CARRITO Y PEDIDOS ==================== */

function getCart() {
  return JSON.parse(localStorage.getItem(CART_STORAGE_KEY)) || [];
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function addToCart(producto, button) {
  ocultarErrorCarrito();
  const cart = getCart();
  const existente = cart.find((item) => item.id === producto.id);

  if (existente) {
    existente.quantity++;
  } else {
    cart.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagenUrl || FALLBACK_IMAGE,
      quantity: 1,
    });
  }

  saveCart(cart);
  updateCartUI();

  button.textContent = "Agregado ✓";
  button.disabled = true;
  setTimeout(() => {
    button.textContent = "Agregar al carrito";
    button.disabled = false;
  }, 800);
}

function cambiarCantidad(id, delta) {
  ocultarErrorCarrito();
  let cart = getCart();
  const item = cart.find((p) => p.id === id);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter((p) => p.id !== id);
  }

  saveCart(cart);
  updateCartUI();
}

function removeFromCart(id) {
  ocultarErrorCarrito();
  const cart = getCart().filter((item) => item.id !== id);
  saveCart(cart);
  updateCartUI();
}

function updateCartUI() {
  const cart = getCart();
  const list = document.getElementById("carrito-items");
  const buyBtn = document.getElementById("realizar-compra");
  list.innerHTML = "";

  let total = 0;
  let totalItems = 0;

  if (cart.length === 0) {
    list.innerHTML =
      '<li class="text-center text-muted-obsidian py-4">Tu carrito está vacío</li>';
    buyBtn.disabled = true;
  } else {
    buyBtn.disabled = false;

    cart.forEach((item) => {
      const subtotal = item.precio * item.quantity;
      total += subtotal;
      totalItems += item.quantity;

      const li = document.createElement("li");
      li.className = "cart-item";
      li.innerHTML = `
        <img src="${item.imagen}" alt="${item.nombre}" onerror="this.src='${FALLBACK_IMAGE}'" />
        <div class="flex-grow-1">
          <div class="d-flex justify-content-between align-items-start gap-2">
            <h6 class="mb-1 small fw-semibold">${item.nombre}</h6>
            <button type="button" class="btn-close btn-close-white btn-remove-item" style="font-size: 0.65rem;" aria-label="Quitar"></button>
          </div>
          <div class="small text-muted-obsidian mb-2">$${Number(item.precio).toFixed(2)} c/u</div>
          <div class="d-flex justify-content-between align-items-center">
            <div class="qty-controls">
              <button type="button" class="qty-btn btn-minus">-</button>
              <span class="small fw-semibold">${item.quantity}</span>
              <button type="button" class="qty-btn btn-plus">+</button>
            </div>
            <strong class="small text-gold">$${subtotal.toFixed(2)}</strong>
          </div>
        </div>
      `;

      li.querySelector(".btn-minus").addEventListener("click", () => cambiarCantidad(item.id, -1));
      li.querySelector(".btn-plus").addEventListener("click", () => cambiarCantidad(item.id, 1));
      li.querySelector(".btn-remove-item").addEventListener("click", () => removeFromCart(item.id));

      list.appendChild(li);
    });
  }

  document.getElementById("carrito-total").textContent = total.toFixed(2);
  document.getElementById("cart-counter").textContent = totalItems;
  document.getElementById("cart-counter-nav").textContent = totalItems;
}

async function realizarPedido() {
  ocultarErrorCarrito();
  const cart = getCart();
  if (cart.length === 0) return;

  const buyBtn = document.getElementById("realizar-compra");
  buyBtn.disabled = true;
  buyBtn.textContent = "Procesando...";

  const payload = {
    usuarioId: USUARIO_ACTUAL_ID,
    itemsPedido: cart.map((item) => ({
      productoId: item.id,
      cantidad: item.quantity,
    })),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const mensajeError = await extraerMensajeError(response, "No se pudo procesar el pedido");
      mostrarErrorCarrito(mensajeError);
      return;
    }

    const pedidoCreado = await response.json();

    document.getElementById("modal-pedido-id").textContent = pedidoCreado.id;
    document.getElementById("modal-pedido-estado").textContent = pedidoCreado.estado;
    document.getElementById("modal-total").textContent = Number(pedidoCreado.total).toFixed(2);

    const modal = new bootstrap.Modal(document.getElementById("compraExitosaModal"));
    modal.show();

    localStorage.removeItem(CART_STORAGE_KEY);
    updateCartUI();
    cargarProductos(categoriaActivaId);
    cargarPedidos();
  } catch (error) {
    mostrarErrorCarrito("Error de conexión con el servidor al intentar crear el pedido.");
  } finally {
    buyBtn.textContent = "Realizar Pedido";
    buyBtn.disabled = getCart().length === 0;
  }
}

async function cargarPedidos() {
  const container = document.getElementById("pedidos-container");
  container.innerHTML = '<p class="text-muted-obsidian">Cargando historial de pedidos...</p>';

  try {
    const response = await fetch(`${API_BASE_URL}/usuarios/${USUARIO_ACTUAL_ID}/pedidos`);
    if (!response.ok) {
      throw new Error(await extraerMensajeError(response, "No se pudo cargar el historial de pedidos"));
    }
    const pedidos = await response.json();
    renderPedidos(pedidos);
  } catch (error) {
    container.innerHTML = `<p class="text-danger small">${error.message}</p>`;
  }
}

function renderPedidos(pedidos) {
  const container = document.getElementById("pedidos-container");
  container.innerHTML = "";

  if (!pedidos || pedidos.length === 0) {
    container.innerHTML =
      '<div class="col-12"><p class="text-muted-obsidian">Todavía no realizaste ningún pedido.</p></div>';
    return;
  }

  // Mostrar primero los pedidos más recientes
  const ordenados = [...pedidos].sort((a, b) => b.id - a.id);

  ordenados.forEach((pedido) => {
    const fecha = pedido.fecha
      ? new Date(pedido.fecha).toLocaleString("es-AR")
      : "Fecha no disponible";

    const itemsHTML = (pedido.items || [])
      .map(
        (item) => `
          <div class="order-item-row d-flex justify-content-between">
            <span>${item.producto ? item.producto.nombre : "Producto"} × ${item.cantidad}</span>
            <span class="text-silver">$${(item.precioUnitario * item.cantidad).toFixed(2)}</span>
          </div>
        `
      )
      .join("");

    const col = document.createElement("div");
    col.className = "col-12 col-lg-6";
    col.innerHTML = `
      <div class="order-card p-3 h-100">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h6 class="mb-0">Pedido #${pedido.id}</h6>
          <span class="badge bg-warning text-dark text-uppercase">${pedido.estado}</span>
        </div>
        <div class="small text-muted-obsidian mb-3">${fecha}</div>
        <div class="mb-3">${itemsHTML}</div>
        <div class="d-flex justify-content-between align-items-center pt-2 border-top border-secondary">
          <span class="small text-muted-obsidian">Total del pedido</span>
          <strong class="text-gold">$${Number(pedido.total).toFixed(2)}</strong>
        </div>
      </div>
    `;
    container.appendChild(col);
  });
}