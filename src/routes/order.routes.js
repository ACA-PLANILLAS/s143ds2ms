const {
  authentication,
  authorization,
} = require("../middleware/auth.middleware");

const {
  placeOrder,
  getAllOrders,
  getOrderById,
  getOwnOrders,
  cancelOrder,
  completeOrder,
} = require("../controller/order.controller");

const { validateId } = require("../validator/uuid.validator");
const validateOrderInput = require("../validator/order.validator");

const applicationAdm = process.env.APPLICATION_ADM || "";
const applicationUser = process.env.APPLICATION_USR || "";
const applicationSuperAdm = process.env.APPLICATION_SDM || "";

const routes = [
  {
    method: "POST",
    url: "/api/orders",
    handler: placeOrder,
    middleware: [
      authentication,
      authorization([applicationUser, applicationAdm, applicationSuperAdm]),
      validateOrderInput,
    ],
  },
  {
    method: "GET",
    url: "/api/orders",
    handler: getAllOrders,
    middleware: [
      authentication,
      authorization([applicationAdm, applicationSuperAdm]),
    ],
  },
  {
    method: "GET",
    url: "/api/orders/:id",
    handler: getOrderById,
    middleware: [
      authentication,
      authorization([applicationUser, applicationAdm, applicationSuperAdm]),
      validateId,
    ],
  },
  {
    method: "GET",
    url: "/api/orders/own",
    handler: getOwnOrders,
    middleware: [
      authentication,
      authorization([applicationUser, applicationAdm, applicationSuperAdm]),
    ],
  },
  {
    method: "PUT",
    url: "/api/orders/:id/cancel",
    handler: cancelOrder,
    middleware: [
      authentication,
      authorization([applicationUser, applicationAdm, applicationSuperAdm]),
      validateId,
    ],
  },
  {
    method: "PUT",
    url: "/api/orders/:id/complete",
    handler: completeOrder,
    middleware: [
      authentication,
      authorization([applicationAdm, applicationSuperAdm]),
      validateId,
    ],
  },
];

module.exports = routes;
