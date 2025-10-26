const helper = require("../helper/response.helper");
const jwt = require("../tools/jwt.tools");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const { dataEncrypt, dataDecrypt } = require("../tools/crypto.tools");
const {
  createUserModel,
  getAllUserModel,
  getUserByIdModel,
  updateUserModel,
  upgradeUserModel,
  deleteUserModel,
  getUserByEmail,
  updateUserToken,
  setUserBannedModel,
  clearUserTokenModel,
} = require("../model/user.model");
const cookie = require("cookie");

const applicationUser = process.env.APPLICATION_USR || "";
const applicationAdm = process.env.APPLICATION_ADM || "";
const s_round = process.env.USER_PSWD_SALT_ROUNDS || 10;

const generateUniqueId = () => {
  return crypto.randomUUID();
};

module.exports = {
  publicSingup: async (req, res) => {
    try {
      const userId = generateUniqueId();
      const { username, email, password, phone, birthdate } = req.body;

      const salt = bcrypt.genSaltSync(parseInt(s_round));
      const _email = dataEncrypt(email);
      const _phone = dataEncrypt(phone);
      const _password = bcrypt.hashSync(password, salt);

      const setData = {
        id: userId,
        username,
        email: _email,
        password: _password,
        phone: _phone,
        birthdate,
        role: applicationUser,
        salt,
      };

      const result = await createUserModel(setData);
      return helper.response(res, 200, "Usuario creado con éxito", result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
  adminGenerator: async (req, res) => {
    try {
      const admId = generateUniqueId();
      const { username, email, password, phone, birthdate } = req.body;

      const salt = bcrypt.genSaltSync(parseInt(s_round));
      const _email = dataEncrypt(email);
      const _phone = dataEncrypt(phone);
      const _password = bcrypt.hashSync(password, salt);

      const setData = {
        id: admId,
        username,
        email: _email,
        password: _password,
        phone: _phone,
        birthdate,
        role: applicationAdm,
        salt,
      };

      const result = await createUserModel(setData);
      return helper.response(res, 200, "Usuario creado con éxito", result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
  getAllUser: async (req, res) => {
    try {
      let result = await getAllUserModel();
      result = result.map((user) => {
        return {
          id: user.id,
          username: user.username,
          // password: user.password,
          email: dataDecrypt(user.email),
          phone: dataDecrypt(user.phone),
          role: user.role,
          birthdate: user.birthdate,
          address: user.address,
          banned: user.banned,
          // token: user.token,
        };
      });
      return helper.response(res, 200, "Usuarios obtenidos con éxito", result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
  getUserById: async (req, res) => {
    try {
      const { id } = req.params;
      const result = await getUserByIdModel(id);

      if (result.length > 0) {
        const { email, phone } = result[0];
        result[0].email = dataDecrypt(email);
        result[0].phone = dataDecrypt(phone);
        return helper.response(
          res,
          200,
          `Usuario obtenido con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  getOwnUser: async (req, res) => {
    try {
      const { id } = req.user;
      const result = await getUserByIdModel(id);

      if (result.length > 0) {
        const { email, phone } = result[0];
        result[0].email = dataDecrypt(email);
        result[0].phone = dataDecrypt(phone);

        return helper.response(
          res,
          200,
          `Usuario obtenido con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  updateUser: async (req, res) => {
    try {
      const { id } = req.params;
      const { username, email, password, phone, birthdate } = req.body;

      const _email = dataEncrypt(email);
      const _phone = dataEncrypt(phone);
      let salt, _password, setData;
      if (password) {
        salt = bcrypt.genSaltSync(parseInt(s_round));
        _password = bcrypt.hashSync(password, salt);

        setData = {
          username,
          email: _email,
          password: _password,
          phone: _phone,
          birthdate,
          salt,
        };
      } else {
        setData = {
          username,
          email: _email,
          phone: _phone,
          birthdate,
          salt,
        };
      }

      const checkId = await getUserByIdModel(id);
      if (checkId.length > 0) {
        const result = await updateUserModel(setData, id);
        if (result.lenght > 0) {
          const { email, phone } = result[0];
          result[0].email = dataDecrypt(email);
          result[0].phone = dataDecrypt(phone);
        }
        return helper.response(
          res,
          200,
          `Usuario actualizado con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  upgradeUser: async (req, res) => {
    try {
      const { id } = req.params;

      const checkId = await getUserByIdModel(id);

      if (checkId.length > 0) {
        const result = await upgradeUserModel(id);
        return helper.response(
          res,
          200,
          `Usuario actualizado con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  updateOwnUser: async (req, res) => {
    try {
      const { id } = req.user;
      const { username, email, password, phone, birthdate } = req.body;

      const salt = bcrypt.genSaltSync(parseInt(s_round));
      const _email = dataEncrypt(email);
      const _phone = dataEncrypt(phone);
      // const _password = bcrypt.hashSync(password, salt);

      const setData = {
        username,
        email: _email,
        // password: _password,
        phone: _phone,
        birthdate,
      };

      const checkId = await getUserByIdModel(id);
      if (checkId.length > 0) {
        const result = await updateUserModel(setData, id);
        if (result) {
          const { email, phone } = result;
          result.email = dataDecrypt(email);
          result.phone = dataDecrypt(phone);
        }
        return helper.response(
          res,
          200,
          `Usuario actualizado con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },

  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;
      const checkId = await getUserByIdModel(id);

      if (checkId.length > 0) {
        const result = await deleteUserModel(id);
        return helper.response(
          res,
          200,
          `Usuario eliminado con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      let message = "Ocurrió un error al procesar la solicitud.";

      if (error.code === "ER_ROW_IS_REFERENCED_2") {
        message =
          "No se puede eliminar este usuario porque tiene órdenes asociadas.";
      }

      return helper.response(res, 400, message, error);
    }
  },

  deleteOwnUser: async (req, res) => {
    try {
      const { id } = req.user;
      const checkId = await getUserByIdModel(id);

      if (checkId.length > 0) {
        const result = await deleteUserModel(id);
        return helper.response(
          res,
          200,
          `Usuario eliminado con éxito por id ${id}`,
          result
        );
      } else {
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );
      }
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
  singin: async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await getUserByEmail(dataEncrypt(email));

      if (!user || !Array.isArray(user) || user.length === 0)
        return helper.response(res, 401, "El usuario no existe");

      const {
        id,
        email: userEmail,
        password: userPassword,
        username,
        birthdate,
        role,
        banned,
      } = user[0];

      if (banned) return helper.response(res, 403, "El usuario está bloqueado");

      //check passwords
      if (!bcrypt.compareSync(password, userPassword))
        return helper.response(res, 401, "Contraseña incorrecta");

      const token = jwt.generateToken(id);

      const response = await updateUserToken(id, token);

      // Set the cookie
      const cookieOptions = {
        httpOnly: true, // The cookie will not be accessible through JavaScript in the browser
        secure: true, // The cookie will only be sent if the connection is secure (HTTPS)
        sameSite: "Strict", // Cookie will not be sent on third party requests
        maxAge: 3600, // The duration of the cookie in seconds
      };

      // Create the cookie
      const jwtCookie = cookie.serialize("jwt", token, cookieOptions);

      // Add the cookie to the response
      res.setHeader("Set-Cookie", jwtCookie);

      return helper.response(
        res,
        200,
        `Token añadido correctamente para ${id}`,
        {
          user: id,
          username: username,
          email: dataDecrypt(userEmail),
          token,
          roles: role,
        }
      );
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
  banUser: async (req, res) => {
    try {
      const { id } = req.params;
      const checkId = await getUserByIdModel(id);

      if (checkId.length === 0)
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );

      // set banned = true
      const result = await setUserBannedModel(id, true);

      // invalidar token si existiera
      await updateUserToken(id, null); // o clearUserTokenModel(id)

      return helper.response(res, 200, `Usuario ${id} bloqueado`, result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
  unbanUser: async (req, res) => {
    try {
      const { id } = req.params;
      const checkId = await getUserByIdModel(id);

      if (checkId.length === 0)
        return helper.response(
          res,
          404,
          `Usuario con id ${id} no encontrado`,
          null
        );

      const result = await setUserBannedModel(id, false);
      return helper.response(res, 200, `Usuario ${id} desbloqueado`, result);
    } catch (error) {
      return helper.response(res, 400, "Solicitud incorrecta", error);
    }
  },
};
