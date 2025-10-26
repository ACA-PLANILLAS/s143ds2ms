const {
  authentication,
  authorization,
} = require("../middleware/auth.middleware");

const {
  createDish,
  getAllDishes,
  getDishById,
  updateDish,
  deleteDish,
  adjustStock,
} = require("../controller/dish.controller");

const { validateId } = require("../validator/uuid.validator");
const validateDishInput = require("../validator/dish.validator");

const applicationAdm = process.env.APPLICATION_ADM || "";
const applicationUser = process.env.APPLICATION_USR || "";
const applicationSuperAdm = process.env.APPLICATION_SDM || "";

const routes = [
  // Público
  {
    method: "GET",
    url: "/api/dishes",
    handler: getAllDishes,
  },
  {
    method: "GET",
    url: "/api/dishes/:id",
    handler: getDishById,
    middleware: [
      authentication,
      authorization([applicationAdm, applicationSuperAdm, applicationUser]),
      validateId,
    ],
  },

  // Admin CRUD
  {
    method: "POST",
    url: "/api/dishes",
    handler: createDish,
    middleware: [
      authentication,
      authorization([applicationAdm, applicationSuperAdm]),
      validateDishInput,
    ],
  },
  {
    method: "PUT",
    url: "/api/dishes/:id",
    handler: updateDish,
    middleware: [
      authentication,
      authorization([applicationAdm, applicationSuperAdm]),
      validateId,
      validateDishInput,
    ],
  },
  {
    method: "DELETE",
    url: "/api/dishes/:id",
    handler: deleteDish,
    middleware: [
      authentication,
      authorization([applicationSuperAdm]),
      validateId,
    ],
  },
  {
    method: "PUT",
    url: "/api/dishes/:id/stock",
    handler: adjustStock,
    middleware: [
      authentication,
      authorization([applicationAdm, applicationSuperAdm]),
      validateId,
    ],
  },
];

module.exports = routes;
