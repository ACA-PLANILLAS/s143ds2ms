const validateInput = require("./validateInput");
const { sendError } = require("../helper/response.helper");

const validateOrderInput = (req, res, next) => {
  if (!req.body) {
    sendError(res, 400, "El cuerpo de la solicitud no puede estar vacío");
    return;
  }

  const { dishId, quantity, order_type, pickup_at } = req.body;

  if (!validateInput(dishId, /^[0-9a-fA-F-]{36}$/, 36, "dishId", res)) return;
  if (quantity === undefined || !/^[1-9]\d{0,3}$/.test(String(quantity))) {
    sendError(res, 400, "Cantidad inválida (debe ser entre 1 y 9999)");
    return;
  }

  if (!["pickup", "purchase"].includes(String(order_type))) {
    sendError(res, 400, "El tipo de pedido debe ser 'pickup' o 'purchase'");
    return;
  }

  // Si es pickup, pickup_at puede ser requerido (opcional según tu flujo)
  if (order_type === "pickup" && pickup_at) {
    // formato datetime simple YYYY-MM-DD HH:MM:SS o YYYY-MM-DDTHH:MM:SS
    if (
      !/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(String(pickup_at))
    ) {
      // if (
      //   !/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d{3})?)?(Z)?$/.test(String(pickup_at))
      // ) {

      sendError(res, 400, "pickup_at debe ser una fecha y hora válida");
      return;
    }
  }

  next();
};

module.exports = validateOrderInput;
