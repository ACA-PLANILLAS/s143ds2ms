const helper = require("../helper/response.helper");
const crypto = require("crypto");
const {
  createDishModel,
  getAllDishesModel,
  getDishByIdModel,
  updateDishModel,
  deleteDishModel,
  adjustStockModel,
  getDishByNameModel,
} = require("../model/dish.model");

const generateUniqueId = () => crypto.randomUUID();

// --- helpers para validar imagen ---
function isPNG(buffer) {
  return buffer
    .slice(0, 8)
    .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
}
function isJPG(buffer) {
  return (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[buffer.length - 2] === 0xff &&
    buffer[buffer.length - 1] === 0xd9
  );
}
function blobToBase64(mime, buffer) {
  if (!buffer) return null;
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

module.exports = {
  // CREATE
  createDish: async (req, res) => {
    try {
      const { role } = req.user || {};
      // opcional: validar permisos
      // if (role !== "administrator" && role !== "superadmin") return helper.response(res, 403, "Prohibido");

      const id = generateUniqueId();
      const {
        name,
        description,
        price,
        total_stock,
        available_stock,
        image_base64,
      } = req.body;

      if (!name) return helper.response(res, 400, "El nombre es obligatorio");

      // evitar duplicados por nombre (opcional)
      const exist = await getDishByNameModel(name);
      if (exist && exist.length > 0)
        return helper.response(res, 409, "Ya existe un plato con ese nombre");

      const setData = {
        id,
        name,
        description: description || null,
        price: parseFloat(price || 0).toFixed(2),
        total_stock: total_stock ? parseInt(total_stock) : 0,
        available_stock:
          typeof available_stock !== "undefined"
            ? parseInt(available_stock)
            : total_stock
            ? parseInt(total_stock)
            : 0,
        is_active: true,
      };

      // Si viene image_base64 -> validar y convertir a Buffer (LONGBLOB)
      if (image_base64) {
        const m = String(image_base64).match(/^data:(image\/\w+);base64,(.+)$/);
        if (!m)
          return helper.response(res, 400, "Formato de imagen_base64 inválido");

        const mime = m[1];
        const data = m[2];
        const buffer = Buffer.from(data, "base64");

        // tamaño máximo 3MB
        if (buffer.length > 3 * 1024 * 1024)
          return helper.response(
            res,
            400,
            "La imagen es demasiado grande (máx. 3 MB)"
          );

        // validar magic bytes (JPG/PNG)
        if (!isPNG(buffer) && !isJPG(buffer))
          return helper.response(
            res,
            400,
            "Tipo de imagen no soportado (solo JPG o PNG)"
          );

        setData.image_blob = buffer;
        setData.image_mime = mime;
      }

      const result = await createDishModel(setData);
      return helper.response(res, 201, "Plato creado con éxito", { id });
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error?.message || error);
    }
  },

  // GET ALL (no devolvemos blob para no inflar payload)
  getAllDishes: async (req, res) => {
    try {
      const result = await getAllDishesModel();
      const transformed = (result || []).map((r) => {
        const dish = {
          id: r.id,
          name: r.name,
          description: r.description,
          price: r.price,
          total_stock: r.total_stock,
          available_stock: r.available_stock,
          is_active: r.is_active,
          created_at: r.created_at,
          updated_at: r.updated_at,
        };

        if (r.image_blob && r.image_mime) {
          try {
            dish.image_base64 = `data:${
              r.image_mime
            };base64,${r.image_blob.toString("base64")}`;
          } catch (e) {
            console.error("Error al convertir blob a base64 para el plato", r.id, e);
            dish.image_base64 = null;
          }
        } else {
          dish.image_base64 = null;
        }

        return dish;
      });

      return helper.response(res, 200, "Platos obtenidos con éxito", transformed);
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error?.message || error);
    }
  },

  // GET BY ID (incluye image_base64)
  getDishById: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await getDishByIdModel(id);
      if (!result || result.length === 0)
        return helper.response(res, 404, "Plato no encontrado", null);

      const r = result[0];
      const dish = {
        id: r.id,
        name: r.name,
        description: r.description,
        price: r.price,
        total_stock: r.total_stock,
        available_stock: r.available_stock,
        is_active: r.is_active,
        created_at: r.created_at,
        updated_at: r.updated_at,
      };

      if (r.image_blob && r.image_mime) {
        try {
          dish.image_base64 = blobToBase64(r.image_mime, r.image_blob);
        } catch (e) {
          console.error("Error al convertir blob a base64:", e);
        }
      }

      return helper.response(res, 200, "Plato obtenido con éxito", dish);
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error?.message || error);
    }
  },

  // UPDATE
  updateDish: async (req, res) => {
    try {
      const { role } = req.user || {};
      // if (role !== "administrator" && role !== "superadmin") return helper.response(res, 403, "Prohibido");

      const { id } = req.params;
      const {
        name,
        description,
        price,
        total_stock,
        available_stock,
        is_active,
        image_base64,
      } = req.body;

      const setData = {};
      if (typeof name !== "undefined") setData.name = name;
      if (typeof description !== "undefined") setData.description = description;
      if (typeof price !== "undefined")
        setData.price = parseFloat(price).toFixed(2);
      if (typeof total_stock !== "undefined")
        setData.total_stock = parseInt(total_stock);
      if (typeof available_stock !== "undefined")
        setData.available_stock = parseInt(available_stock);
      if (typeof is_active !== "undefined") setData.is_active = !!is_active;

      // validar existencia
      const check = await getDishByIdModel(id);
      if (!check || check.length === 0)
        return helper.response(res, 404, "Plato no encontrado");

      // si envían nueva imagen
      if (image_base64) {
        const m = String(image_base64).match(/^data:(image\/\w+);base64,(.+)$/);
        if (!m)
          return helper.response(res, 400, "Formato de imagen_base64 inválido");

        const mime = m[1];
        const data = m[2];
        const buffer = Buffer.from(data, "base64");

        if (buffer.length > 3 * 1024 * 1024)
          return helper.response(
            res,
            400,
            "La imagen es demasiado grande (máx. 3 MB)"
          );
        if (!isPNG(buffer) && !isJPG(buffer))
          return helper.response(
            res,
            400,
            "Tipo de imagen no soportado (solo JPG o PNG)"
          );

        setData.image_blob = buffer;
        setData.image_mime = mime;
      }

      const result = await updateDishModel(setData, id);
      return helper.response(res, 200, "Plato actualizado con éxito", result);
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error?.message || error);
    }
  },

  // DELETE
  deleteDish: async (req, res) => {
    try {
      const { role } = req.user || {};
      // if (role !== "superadmin")
      //   return helper.response(res, 403, "Prohibido: solo el superadmin puede eliminar platos");

      const { id } = req.params;
      const check = await getDishByIdModel(id);
      if (!check || check.length === 0)
        return helper.response(res, 404, "Plato no encontrado");

      const result = await deleteDishModel(id);
      return helper.response(res, 200, "Plato eliminado con éxito", result);
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error?.message || error);
    }
  },

  // ADJUST STOCK
  adjustStock: async (req, res) => {
    try {
      const { role } = req.user || {};
      // if (role !== "administrator" && role !== "superadmin") return helper.response(res, 403, "Prohibido");

      const { id } = req.params;
      const { delta } = req.body;
      if (typeof delta === "undefined")
        return helper.response(res, 400, "El campo delta es obligatorio");

      const check = await getDishByIdModel(id);
      if (!check || check.length === 0)
        return helper.response(res, 404, "Plato no encontrado");

      const result = await adjustStockModel(id, parseInt(delta));
      return helper.response(res, 200, "Stock ajustado con éxito", result);
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error?.message || error);
    }
  },
};
