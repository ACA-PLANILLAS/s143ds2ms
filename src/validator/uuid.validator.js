const { sendError } = require("../helper/response.helper");

const isValidUUID = (res, data) => {
  const uuidPattern =
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

  if (!uuidPattern.test(data)) {
    //sendError(res, 400, `Formato de ID inválido`);
    return false;
  }

  return true;
};

const validateReference = (req, res, next) => {
  if (!req.body) {
    return sendError(
      res,
      400,
      `El cuerpo de la solicitud no puede estar vacío`
    );
  }

  const { id } = req.user;

  if (!isValidUUID(res, id)) return sendError(res, 400, `ID inválido ${id}`);

  next();
};

const validateId = (req, res, next) => {
  const { id } = req.params;
  const { id: userId } = req.user;
  if (!isValidUUID(res, id)) return sendError(res, 400, `ID inválido ${id}`);
  if (userId)
    if (!isValidUUID(res, id))
      return sendError(res, 400, "ID de usuario inválido");

  next();
};

module.exports = {
  validateReference,
  validateId,
};
