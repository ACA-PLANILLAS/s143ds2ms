const helper = require("../helper/response.helper");
const crypto = require("crypto");

const {
  createOrderModel,
  getOrderByIdModel,
  getAllOrdersModel,
  getUserOrdersModel,
  updateOrderModel,
  getActiveOrderByDishAndUserModel,
} = require("../model/order.model");

const { getDishByIdModel, adjustStockModel } = require("../model/dish.model");

const generateUniqueId = () => crypto.randomUUID();

module.exports = {
  // dentro de order.controller.js (reemplazar placeOrder y cancelOrder)

  placeOrder: async (req, res) => {
    try {
      const { id: userId } = req.user;
      const { dishId, quantity, order_type, pickup_at } = req.body;

      // validar quantity como entero positivo
      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0)
        return helper.response(res, 400, "Cantidad inválida");

      // validar existencia de plato
      const dish = await getDishByIdModel(dishId);
      if (!dish || dish.length === 0)
        return helper.response(res, 404, "Plato no encontrado");
      const dishRow = dish[0];

      // parsear available_stock como entero
      const available = parseInt(dishRow.available_stock);
      if (isNaN(available))
        return helper.response(
          res,
          500,
          "Stock del plato dañado en la base de datos"
        );

      // comprobar stock
      if (available < qty)
        return helper.response(res, 409, "No hay suficiente stock disponible");

      // evitar múltiples pedidos pendientes idénticos (opcional)
      const existing = await getActiveOrderByDishAndUserModel(dishId, userId);
      if (existing && existing.length > 0)
        return helper.response(
          res,
          409,
          "Ya tienes un pedido pendiente para este plato"
        );

      // calcular total
      const total = parseFloat(dishRow.price) * qty;
      const orderId = generateUniqueId();

      const setData = {
        id: orderId,
        dishId,
        userId,
        quantity: qty,
        order_type,
        status: "pending",
        total_amount: total.toFixed(2),
        pickup_at: pickup_at || null,
      };

      // insertar pedido
      const result = await createOrderModel(setData);

      // decrementar stock y validar actualización
      const adjustResult = await adjustStockModel(dishId, -qty);
      if (
        !adjustResult ||
        typeof adjustResult.affectedRows === "undefined" ||
        adjustResult.affectedRows === 0
      ) {
        // intentar marcar la orden como 'failed' si el ajuste de stock falla
        try {
          await updateOrderModel(orderId, { status: "failed" });
        } catch (e) {
          console.error(
            "Error al marcar el pedido como fallido tras error de stock:",
            e
          );
        }
        return helper.response(
          res,
          409,
          "No hay suficiente stock disponible (actualización concurrente)"
        );
      }

      return helper.response(res, 200, "Pedido realizado con éxito", result);
    } catch (error) {
      console.error(error);
      return helper.response(
        res,
        400,
        "Solicitud incorrecta",
        error?.message || error
      );
    }
  },

  getAllOrders: async (req, res) => {
    try {
      const { role } = req.user;
      // if (role !== "admin" && role !== "superadmin")
      //   return helper.response(res, 403, "Prohibido: permisos insuficientes");
      const result = await getAllOrdersModel();
      return helper.response(res, 200, "Pedidos obtenidos con éxito", result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  getOrderById: async (req, res) => {
    try {
      const { id } = req.params;
      const { id: userId, role } = req.user;
      const result = await getOrderByIdModel(id);
      if (!result || result.length === 0)
        return helper.response(res, 404, "Pedido no encontrado");

      const order = result[0];
      // propietario o admin puede ver
      if (role === "user" && order.userId !== userId)
        return helper.response(
          res,
          403,
          "Prohibido: no puedes ver pedidos de otros usuarios"
        );

      return helper.response(res, 200, "Pedido obtenido con éxito", result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  getOwnOrders: async (req, res) => {
    try {
      const { id: userId } = req.user;
      const result = await getUserOrdersModel(userId);
      const transformed = (result || []).map((r) => {
        return {
          ...r,
          image_base64:
            r.image_blob && r.image_mime
              ? `data:${r.image_mime};base64,${r.image_blob.toString("base64")}`
              : null,
        };
      });

      return helper.response(
        res,
        200,
        "Pedidos del usuario obtenidos con éxito",
        transformed
      );
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  cancelOrder: async (req, res) => {
    try {
      const { id } = req.params; // order id
      const { id: userId, role } = req.user;

      const orderRows = await getOrderByIdModel(id);
      if (!orderRows || orderRows.length === 0)
        return helper.response(res, 404, "Pedido no encontrado");
      const order = orderRows[0];

      // solo dueño o admin puede cancelar
      if (role === "user" && order.userId !== userId)
        return helper.response(
          res,
          403,
          "Prohibido: no puedes cancelar pedidos de otros usuarios"
        );

      if (order.status === "cancelled")
        return helper.response(res, 409, "El pedido ya fue cancelado");
      if (order.status === "completed")
        return helper.response(
          res,
          409,
          "No se puede cancelar un pedido completado"
        );

      const setData = {
        status: "cancelled",
        cancelled_at: new Date().toISOString().slice(0, 19).replace("T", " "),
      };

      const result = await updateOrderModel(id, setData);

      // devolver stock
      const qty = parseInt(order.quantity);
      if (!isNaN(qty) && qty > 0) {
        const adjustResult = await adjustStockModel(order.dishId, qty);
        if (
          !adjustResult ||
          typeof adjustResult.affectedRows === "undefined" ||
          adjustResult.affectedRows === 0
        ) {
          console.error(
            "Advertencia: el stock no se incrementó al cancelar el pedido",
            id
          );
        }
      } else {
        console.error(
          "Advertencia: cantidad del pedido inválida al cancelar:",
          order.quantity
        );
      }

      // intentar incrementar contador de cancelaciones en dish (opcional)
      try {
        const { incrementCancelCountModel } = require("../model/dish.model");
        if (incrementCancelCountModel) {
          await incrementCancelCountModel(order.dishId);
        }
      } catch (e) {
        console.error(
          "No se pudo incrementar el contador de cancelaciones del plato:",
          e.message || e
        );
      }

      return helper.response(res, 200, "Pedido cancelado con éxito", result);
    } catch (error) {
      console.error(error);
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  completeOrder: async (req, res) => {
    try {
      // marcar como completed (solo admin/cocina)
      const { role } = req.user;
      // if (role !== "admin" && role !== "superadmin")
      //   return helper.response(res, 403, "Prohibido");

      const { id } = req.params;
      const orderRows = await getOrderByIdModel(id);
      if (!orderRows || orderRows.length === 0)
        return helper.response(res, 404, "Pedido no encontrado");
      const order = orderRows[0];

      if (order.status === "completed")
        return helper.response(res, 409, "El pedido ya fue completado");

      const setData = { status: "completed" };
      const result = await updateOrderModel(id, setData);
      return helper.response(res, 200, "Pedido completado con éxito", result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
};
