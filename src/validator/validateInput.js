const { sendError } = require("../helper/response.helper");

const validateInput = (input, pattern, maxLength, message, res) => {
  if (input === undefined || input === null || input.trim() === "") {
    sendError(res, 400, `Falta el campo ${message}`);
    return false;
  }
  if (pattern && !pattern.test(input)) {
    sendError(res, 400, `Formato de ${message} inválido`);
    return false;
  }
  if (input.length > maxLength) {
    sendError(res, 400, `Longitud de ${message} inválida`);
    return false;
  }
  return true;
};

module.exports = validateInput;
