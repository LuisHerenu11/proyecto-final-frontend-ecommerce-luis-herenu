# OBSIDIAN — E-Commerce Frontend

Interfaz web de la tienda de joyería dark/rock **OBSIDIAN**, desarrollada en HTML5, CSS3 (Bootstrap 5) y JavaScript (Fetch API), conectada a la API RESTful de Spring Boot y MySQL.

- **Repositorio Backend:** [proyecto-final-backend-ecommerce-luis-herenu](https://github.com/TU_USUARIO/proyecto-final-backend-ecommerce-luis-herenu)

## Funcionalidades

- Visualización dinámica del catálogo desde `GET /api/productos` con filtro por categorías (`GET /api/categorias`) y buscador en tiempo real.
- Alta y eliminación de productos desde la interfaz (`POST /api/productos` y `DELETE /api/productos/{id}`).
- Carrito de compras persistente en `localStorage` con control de cantidades y envío de órdenes a `POST /api/pedidos`.
- Manejo visual de errores de negocio (`400 Bad Request` por stock insuficiente, `404 Not Found` y errores de conexión).
- Historial de pedidos del usuario activo consultado desde `GET /api/usuarios/1/pedidos`.

## Cómo Ejecutarlo

1. Clonar y levantar primero el [backend en Spring Boot](https://github.com/TU_USUARIO/proyecto-final-backend-ecommerce-luis-herenu) en `http://localhost:8080`.
2. Abrir esta carpeta en Visual Studio Code y ejecutar `index.html` con **Live Server** (`http://127.0.0.1:5500`), o levantar un servidor local en el puerto `5500`:

```bash
python -m http.server 5500

Autor
Luis Marcelo Hereñú

