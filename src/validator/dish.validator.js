const validateInput = require("./validateInput");
const { sendError } = require("../helper/response.helper");

const validateDishInput = (req, res, next) => {
  if (!req.body) {
    sendError(res, 400, "El cuerpo de la solicitud no puede estar vacío");
    return;
  }

  const { name, description, price, total_stock, available_stock } = req.body;

  if (!validateInput(name, /^[\w\s\.,'"-]{1,255}$/, 255, "nombre", res)) return;
  if (
    description &&
    !validateInput(description, /^.{0,2000}$/, 2000, "descripción", res)
  )
    return;

  // price: formato decimal (máx 2 decimales)
  if (
    typeof price === "undefined" ||
    !/^\d+(\.\d{1,2})?$/.test(String(price))
  ) {
    sendError(res, 400, "Precio inválido");
    return;
  }

  if (total_stock !== undefined) {
    if (!/^\d{1,6}$/.test(String(total_stock))) {
      sendError(res, 400, "Valor de stock total inválido");
      return;
    }
  }
  if (available_stock !== undefined) {
    if (!/^\d{1,6}$/.test(String(available_stock))) {
      sendError(res, 400, "Valor de stock disponible inválido");
      return;
    }
  }

  next();
};

module.exports = validateDishInput;
