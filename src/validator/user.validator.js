const validateInput = require("./validateInput");
const { sendError } = require("../helper/response.helper");

const validateUserInput = (req, res, next) => {
  if (!req.body) {
    sendError(res, 400, `El cuerpo de la solicitud no puede estar vacío`);
    return;
  }

  const { username, password, email, phone } = req.body;

  if (
    !validateInput(username, /^[a-zA-Z0-9_\s]+$/, 255, "nombre de usuario", res)
  )
    return;
  if (!validateInput(password, null, 255, "contraseña", res)) return;
  if (!validateInput(phone, /^[\d()-\s]+$/, 20, "número de teléfono", res))
    return;

  if (
    !validateInput(
      email,
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      255,
      "correo electrónico",
      res
    )
  )
    return;

  next();
};

const validateUserUpdateInput = (req, res, next) => {
  if (!req.body) {
    sendError(res, 400, `El cuerpo de la solicitud no puede estar vacío`);
    return;
  }

  const { username, password, email, phone } = req.body;

  if (
    !validateInput(username, /^[a-zA-Z0-9_\s]+$/, 255, "nombre de usuario", res)
  )
    return;
  if (!validateInput(phone, /^[\d()-\s]+$/, 20, "número de teléfono", res))
    return;

  if (
    !validateInput(
      email,
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      255,
      "correo electrónico",
      res
    )
  )
    return;

  next();
};

module.exports = { validateUserInput, validateUserUpdateInput };
